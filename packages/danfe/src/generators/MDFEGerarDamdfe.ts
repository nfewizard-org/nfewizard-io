/*
 * This file is part of NFeWizard.
 *
 * NFeWizard is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * NFeWizard is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with NFeWizard. If not, see <https://www.gnu.org/licenses/>.
 */
import bwipjs from 'bwip-js';
import fs from 'fs';
import type { LayoutMDFe, MDFeGerarDamdfeFromXmlProps, MDFeGerarDamdfeProps, ProtMDFe } from '@nfewizard/types/mdfe';
import { XmlParser } from '@nfewizard/shared';
import { format, parseISO } from 'date-fns';
import PDFDocument from 'pdfkit';
import QRCode from 'qrcode';

/** Margem lateral da página (A4 = 595.28 x 841.89 pt). */
const MARGEM = 20;
/** Largura útil da página retrato. */
const LARGURA = 595.28 - MARGEM * 2;
/** Limite inferior do conteúdo (deixa espaço para o rodapé com a paginação). */
const LIMITE_INFERIOR = 815;
/** URL padrão do QR Code da consulta pública, usada quando o MDF-e não traz `qrCodMDFe`. */
const URL_QRCODE_PADRAO = 'https://dfe-portal.svrs.rs.gov.br/mdfe/qrCode';

const AVISO_HOMOLOGACAO = 'EMITIDO EM AMBIENTE DE HOMOLOGAÇÃO - SEM VALOR FISCAL';

const DESCRICAO_MODAL: Record<string, string> = {
    '1': 'RODOVIÁRIO',
    '2': 'AÉREO',
    '3': 'AQUAVIÁRIO',
    '4': 'FERROVIÁRIO',
};

const DESCRICAO_TIPO_EMITENTE: Record<string, string> = {
    '1': 'PRESTADOR DE SERVIÇO DE TRANSPORTE',
    '2': 'TRANSPORTADOR DE CARGA PRÓPRIA',
    '3': 'PRESTADOR DE SERVIÇO DE TRANSPORTE COM CT-e GLOBALIZADO',
};

const DESCRICAO_TIPO_TRANSPORTADOR: Record<string, string> = {
    '1': 'ETC',
    '2': 'TAC',
    '3': 'CTC',
};

const DESCRICAO_TIPO_RODADO: Record<string, string> = {
    '01': 'TRUCK',
    '02': 'TOCO',
    '03': 'CAVALO MECÂNICO',
    '04': 'VAN',
    '05': 'UTILITÁRIO',
    '06': 'OUTROS',
};

const DESCRICAO_TIPO_CARROCERIA: Record<string, string> = {
    '00': 'NÃO APLICÁVEL',
    '01': 'ABERTA',
    '02': 'FECHADA/BAÚ',
    '03': 'GRANELEIRA',
    '04': 'PORTA CONTAINER',
    '05': 'SIDER',
};

const DESCRICAO_RESP_SEGURO: Record<string, string> = {
    '1': 'EMITENTE DO MDF-e',
    '2': 'RESPONSÁVEL PELA CONTRATAÇÃO DO SERVIÇO DE TRANSPORTE',
};

type CampoOptions = {
    align?: 'left' | 'center' | 'right';
    fontSize?: number;
    bold?: boolean;
    /** Permite quebra de linha dentro da caixa. */
    multiline?: boolean;
};

type DocumentoLista = { tipo: string; chave: string };
type GrupoDocumentos = { municipio: string; documentos: DocumentoLista[] };

/** Converte um valor opcional em array (o parser de XML devolve objeto quando há um único elemento). */
function toArray<T>(value: T | T[] | undefined | null): T[] {
    if (value === undefined || value === null || value === '') return [];
    return (Array.isArray(value) ? value : [value]).filter((item) => item !== undefined && item !== null);
}

function texto(value: unknown): string {
    if (value === undefined || value === null) return '';
    return String(value).trim();
}

class MDFeGerarDamdfe {
    data: MDFeGerarDamdfeProps['data'];
    chave: string;
    outputPath: string;
    logo?: string | Buffer;
    orientacao: 'portrait' | 'landscape';
    enviada: boolean;
    mdfe: LayoutMDFe;
    protMDFe?: ProtMDFe;
    doc: InstanceType<typeof PDFDocument>;
    barcodeBuffer: Buffer | null = null;
    qrcodeBuffer: Buffer | null = null;
    private y = 0;

    constructor(props: MDFeGerarDamdfeProps) {
        const { data, chave, outputPath, logo, orientacao } = props;

        this.data = data;
        this.chave = texto(chave).replace(/^MDFe/i, '').replace(/\s+/g, '');
        this.outputPath = outputPath;
        this.logo = logo;
        this.orientacao = orientacao ?? 'portrait';
        this.protMDFe = data.protMDFe;

        const mdfe = Array.isArray(data.MDFe) ? data.MDFe[0] : data.MDFe;
        if (!mdfe?.infMDFe) {
            throw new Error('DAMDFE: dados do MDF-e (`MDFe.infMDFe`) não informados.');
        }
        this.mdfe = mdfe;

        // Considera autorizado apenas com protocolo de uso (cStat 100) ou quando forçado pelo consumidor.
        const cStat = texto(this.protMDFe?.infProt?.cStat);
        this.enviada = Boolean(data.forceTransmitida) || (Boolean(this.protMDFe?.infProt?.nProt) && (cStat === '' || cStat === '100'));

        this.doc = new PDFDocument({
            margins: { top: MARGEM, right: MARGEM, bottom: 12, left: MARGEM },
            size: 'a4',
            bufferPages: true,
            layout: this.orientacao,
            font: 'Helvetica',
        });
    }

    // ---------------------------------------------------------------- utilidades

    get infMDFe() {
        return this.mdfe.infMDFe;
    }

    get homologacao(): boolean {
        return texto(this.infMDFe.ide.tpAmb) === '2';
    }

    get contingencia(): boolean {
        return texto(this.infMDFe.ide.tpEmis) === '2';
    }

    formatDecimal(value: string | number | undefined | null, minimumFractionDigits = 2, maximumFractionDigits = 2): string {
        const valueText = texto(value) || '0';
        const normalized = valueText.includes(',') ? valueText.replace(/\./g, '').replace(',', '.') : valueText;
        const parsed = parseFloat(normalized);
        return (Number.isNaN(parsed) ? 0 : parsed).toLocaleString('pt-BR', { minimumFractionDigits, maximumFractionDigits });
    }

    formatDate(value: string | undefined | null, mask = 'dd/MM/yyyy'): string {
        if (!value) return '';
        try {
            return format(parseISO(String(value)), mask);
        } catch {
            return String(value);
        }
    }

    /** Máscara de CNPJ (numérico ou alfanumérico) ou CPF. */
    formatDocumento(value: unknown): string {
        const doc = texto(value).replace(/[^0-9A-Za-z]/g, '').toUpperCase();
        if (doc.length === 14) {
            return `${doc.slice(0, 2)}.${doc.slice(2, 5)}.${doc.slice(5, 8)}/${doc.slice(8, 12)}-${doc.slice(12)}`;
        }
        if (doc.length === 11) {
            return `${doc.slice(0, 3)}.${doc.slice(3, 6)}.${doc.slice(6, 9)}-${doc.slice(9)}`;
        }
        return texto(value);
    }

    formatCEP(value: unknown): string {
        const cep = texto(value).replace(/\D/g, '');
        return cep.length === 8 ? `${cep.slice(0, 5)}-${cep.slice(5)}` : texto(value);
    }

    formatChave(chave: string): string {
        return chave.replace(/\s+/g, '').replace(/(.{4})/g, '$1 ').trim();
    }

    /** Número do MDF-e com zeros à esquerda removidos (como impresso no documento). */
    private numeroMDFe(): string {
        return texto(this.infMDFe.ide.nMDF).replace(/^0+(?=\d)/, '');
    }

    getUnidadePeso(): string {
        return texto(this.infMDFe.tot?.cUnid) === '02' ? 'TON' : 'KG';
    }

    getPeso(): string {
        const unidade = this.getUnidadePeso();
        return `${this.formatDecimal(this.infMDFe.tot?.qCarga, 3, 4)} ${unidade}`;
    }

    getQrCodeUrl(): string {
        const supl = this.mdfe.infMDFeSupl?.qrCodMDFe;
        if (supl) return texto(supl);
        const chave = this.chave || texto(this.infMDFe.Id).replace(/^MDFe/, '');
        return `${URL_QRCODE_PADRAO}?chMDFe=${chave}&tpAmb=${texto(this.infMDFe.ide.tpAmb) || '2'}`;
    }

    getProtocolo(): string {
        const infProt = this.protMDFe?.infProt;
        if (!infProt?.nProt) return '';
        const dh = this.formatDate(infProt.dhRecbto, 'dd/MM/yyyy HH:mm:ss');
        return dh ? `${infProt.nProt} - ${dh}` : String(infProt.nProt);
    }

    /** Agrupa os documentos fiscais vinculados por município de descarga. */
    getDocumentos(): GrupoDocumentos[] {
        return toArray(this.infMDFe.infDoc?.infMunDescarga).map((mun) => {
            const documentos: DocumentoLista[] = [];
            toArray(mun.infCTe).forEach((d) => documentos.push({ tipo: 'CT-e', chave: texto(d.chCTe) }));
            toArray(mun.infNFe).forEach((d) => documentos.push({ tipo: 'NF-e', chave: texto(d.chNFe) }));
            toArray(mun.infMDFeTransp).forEach((d) => documentos.push({ tipo: 'MDF-e', chave: texto(d.chMDFe) }));
            return { municipio: texto(mun.xMunDescarga), documentos };
        });
    }

    getObservacoes(): string {
        const infAdic = this.infMDFe.infAdic;
        return [infAdic?.infAdFisco, infAdic?.infCpl].map(texto).filter(Boolean).join(' | ');
    }

    // ---------------------------------------------------------------- imagens

    async generateBarcode(data: string): Promise<Buffer | null> {
        try {
            // A chave de acesso (44 dígitos) usa o subconjunto C do CODE-128.
            const pngBuffer = await bwipjs.toBuffer({ bcid: 'code128', text: data, scaleX: 4, height: 14, includetext: false });
            this.barcodeBuffer = pngBuffer;
            return pngBuffer;
        } catch (err) {
            console.error('Erro ao gerar código de barras:', err);
            this.barcodeBuffer = null;
            return null;
        }
    }

    async generateQRCode(text: string): Promise<Buffer | null> {
        if (!text) {
            this.qrcodeBuffer = null;
            return null;
        }
        try {
            const pngBuffer = await QRCode.toBuffer(text, { color: { dark: '#000000', light: '#FFFFFF' }, margin: 1, width: 300 });
            this.qrcodeBuffer = pngBuffer;
            return pngBuffer;
        } catch (err) {
            console.error('Erro ao gerar QR Code:', err);
            this.qrcodeBuffer = null;
            return null;
        }
    }

    // ---------------------------------------------------------------- desenho

    private traco(width = 0.75) {
        this.doc.lineWidth(width).strokeColor('#1c1c1c').fillColor('black');
    }

    /** Retângulo com rótulo em fonte reduzida e conteúdo logo abaixo. */
    private campo(x: number, y: number, width: number, height: number, label: string, value: string, options: CampoOptions = {}) {
        const { align = 'left', fontSize = 8, bold = false, multiline = false } = options;
        this.traco();
        this.doc.rect(x, y, width, height).stroke();
        this.doc.font('Helvetica').fontSize(5.5).text(label, x + 3, y + 2, { width: width - 6, lineBreak: false, ellipsis: true });
        this.doc.font(bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(fontSize).text(value, x + 3, y + 10, {
            width: width - 6,
            height: height - 11,
            align,
            lineBreak: multiline,
            ellipsis: !multiline,
        });
    }

    /** Faixa de título de seção. */
    private titulo(texto: string) {
        this.garantirEspaco(26);
        this.doc.rect(MARGEM, this.y, LARGURA, 10).fillAndStroke('#e8e8e8', '#1c1c1c');
        this.doc.fillColor('black').font('Helvetica-Bold').fontSize(6.5).text(texto, MARGEM + 3, this.y + 2.5, { width: LARGURA - 6, lineBreak: false });
        this.y += 10;
    }

    /** Distribui campos lado a lado na largura útil, proporcionalmente aos pesos. */
    private linha(altura: number, campos: Array<{ label: string; value: string; peso?: number; options?: CampoOptions }>) {
        this.garantirEspaco(altura + 2);
        const totalPeso = campos.reduce((acc, c) => acc + (c.peso ?? 1), 0);
        let x = MARGEM;
        campos.forEach((c, i) => {
            const largura = i === campos.length - 1 ? MARGEM + LARGURA - x : (LARGURA * (c.peso ?? 1)) / totalPeso;
            this.campo(x, this.y, largura, altura, c.label, c.value, c.options);
            x += largura;
        });
        this.y += altura;
    }

    private garantirEspaco(altura: number) {
        if (this.y + altura > LIMITE_INFERIOR) {
            this.doc.addPage();
        }
    }

    /** Cabeçalho simplificado das páginas de continuação. */
    private cabecalhoContinuacao() {
        this.y = MARGEM;
        this.campo(MARGEM, this.y, LARGURA * 0.6, 26, 'DAMDFE - DOCUMENTO AUXILIAR DE MANIFESTO ELETRÔNICO DE DOCUMENTOS FISCAIS', texto(this.infMDFe.emit.xNome), { bold: true });
        this.campo(MARGEM + LARGURA * 0.6, this.y, LARGURA * 0.4, 26, 'CHAVE DE ACESSO', this.formatChave(this.chave), { fontSize: 6.5 });
        this.y += 28;
    }

    private marcaDagua() {
        if (!this.homologacao && this.enviada) return;
        const mensagem = this.homologacao ? 'SEM VALOR FISCAL' : 'NÃO AUTORIZADO';
        this.doc.save();
        this.doc.fillColor('#d0d0d0').opacity(0.35).font('Helvetica-Bold').fontSize(48);
        this.doc.rotate(-45, { origin: [297, 420] });
        this.doc.text(mensagem, 17, 395, { width: 560, align: 'center', lineBreak: false });
        this.doc.restore();
    }

    // ---------------------------------------------------------------- blocos

    private blocoCabecalho() {
        const { ide, emit } = this.infMDFe;
        const topo = this.y;
        const alturaCabecalho = 92;
        const larguraEmitente = LARGURA * 0.52;

        // Emitente
        this.traco();
        this.doc.rect(MARGEM, topo, larguraEmitente, alturaCabecalho).stroke();
        let textoX = MARGEM + 4;
        if (this.logo) {
            try {
                this.doc.image(this.logo, MARGEM + 4, topo + 4, { fit: [56, 56] });
                textoX = MARGEM + 64;
            } catch {
                // logo inválida não impede a emissão do documento auxiliar
            }
        }
        const endereco = emit.enderEmit;
        const linhasEndereco = [
            [endereco?.xLgr, endereco?.nro, endereco?.xCpl].map(texto).filter(Boolean).join(', '),
            [endereco?.xBairro, endereco?.xMun && `${endereco.xMun}/${endereco.UF}`, endereco?.CEP && `CEP ${this.formatCEP(endereco.CEP)}`].map(texto).filter(Boolean).join(' - '),
            endereco?.fone ? `Fone: ${endereco.fone}` : '',
        ].filter(Boolean);
        this.doc.font('Helvetica-Bold').fontSize(9).text(texto(emit.xNome), textoX, topo + 6, { width: MARGEM + larguraEmitente - textoX - 4, height: 24 });
        this.doc.font('Helvetica').fontSize(7);
        this.doc.text(`${emit.CNPJ ? 'CNPJ' : 'CPF'}: ${this.formatDocumento(emit.CNPJ ?? emit.CPF)}${emit.IE ? `   IE: ${emit.IE}` : ''}`, textoX, topo + 32, {
            width: MARGEM + larguraEmitente - textoX - 4,
            lineBreak: false,
        });
        this.doc.text(linhasEndereco.join('\n'), textoX, topo + 42, { width: MARGEM + larguraEmitente - textoX - 4, height: 46 });

        // Título e QR Code
        const xDireita = MARGEM + larguraEmitente;
        const larguraDireita = LARGURA - larguraEmitente;
        this.doc.rect(xDireita, topo, larguraDireita, alturaCabecalho).stroke();
        this.doc.font('Helvetica-Bold').fontSize(11).text('DAMDFE', xDireita + 4, topo + 6, { width: larguraDireita - 90, align: 'center', lineBreak: false });
        this.doc.font('Helvetica').fontSize(6.5).text('Documento Auxiliar de Manifesto Eletrônico de Documentos Fiscais', xDireita + 4, topo + 22, { width: larguraDireita - 90, align: 'center' });
        this.doc.font('Helvetica').fontSize(6).text(`Tipo do emitente: ${DESCRICAO_TIPO_EMITENTE[texto(ide.tpEmit)] ?? texto(ide.tpEmit)}`, xDireita + 4, topo + 52, { width: larguraDireita - 90, align: 'center' });
        if (this.qrcodeBuffer) {
            this.doc.image(this.qrcodeBuffer, xDireita + larguraDireita - 84, topo + 6, { fit: [78, 78] });
        }
        this.y = topo + alturaCabecalho;

        // Identificação
        this.linha(24, [
            { label: 'MODELO', value: texto(ide.mod) || '58', peso: 0.7, options: { align: 'center' } },
            { label: 'SÉRIE', value: texto(ide.serie), peso: 0.7, options: { align: 'center' } },
            { label: 'NÚMERO', value: this.numeroMDFe(), peso: 1, options: { align: 'center' } },
            { label: 'FL', value: '1/1', peso: 0.6, options: { align: 'center' } },
            { label: 'DATA E HORA DE EMISSÃO', value: this.formatDate(ide.dhEmi, 'dd/MM/yyyy HH:mm:ss'), peso: 1.6, options: { align: 'center' } },
            { label: 'UF CARREGAMENTO', value: texto(ide.UFIni), peso: 1, options: { align: 'center' } },
            { label: 'UF DESCARREGAMENTO', value: texto(ide.UFFim), peso: 1, options: { align: 'center' } },
        ]);

        if (texto(ide.dhIniViagem)) {
            this.linha(24, [{ label: 'DATA E HORA PREVISTA PARA O INÍCIO DA VIAGEM', value: this.formatDate(ide.dhIniViagem, 'dd/MM/yyyy HH:mm:ss') }]);
        }

        // Aviso de ambiente de homologação (centralizado, caixa alta)
        if (this.homologacao) {
            this.garantirEspaco(16);
            this.traco();
            this.doc.rect(MARGEM, this.y, LARGURA, 16).stroke();
            this.doc.font('Helvetica-Bold').fontSize(9).text(AVISO_HOMOLOGACAO, MARGEM, this.y + 4.5, { width: LARGURA, align: 'center', lineBreak: false });
            this.y += 16;
        }

        // Código de barras + chave + protocolo
        const alturaChave = 56;
        const larguraCodigo = LARGURA * 0.58;
        this.traco();
        this.doc.rect(MARGEM, this.y, larguraCodigo, alturaChave).stroke();
        if (this.barcodeBuffer) {
            this.doc.image(this.barcodeBuffer, MARGEM + 6, this.y + 5, { width: larguraCodigo - 12, height: 26 });
        }
        this.doc.font('Helvetica').fontSize(5.5).text('CHAVE DE ACESSO', MARGEM + 4, this.y + 34, { lineBreak: false });
        this.doc.font('Helvetica-Bold').fontSize(8).text(this.formatChave(this.chave), MARGEM + 4, this.y + 43, { width: larguraCodigo - 8, align: 'center', lineBreak: false });

        const xProtocolo = MARGEM + larguraCodigo;
        const larguraProtocolo = LARGURA - larguraCodigo;
        this.doc.rect(xProtocolo, this.y, larguraProtocolo, alturaChave).stroke();
        this.doc.font('Helvetica').fontSize(5.5).text('PROTOCOLO DE AUTORIZAÇÃO DE USO', xProtocolo + 4, this.y + 2, { width: larguraProtocolo - 8, lineBreak: false });
        const protocolo = this.getProtocolo();
        const mensagens: string[] = [];
        if (this.contingencia) {
            mensagens.push('EMISSÃO EM CONTINGÊNCIA', 'Obrigatória a autorização em até 168 horas após a emissão');
        }
        if (this.enviada && protocolo) {
            mensagens.push(protocolo);
        } else if (!this.enviada) {
            mensagens.push('MDF-e SEM PROTOCOLO DE AUTORIZAÇÃO DE USO', this.contingencia ? '' : 'DOCUMENTO SEM VALOR FISCAL');
        }
        this.doc.font('Helvetica-Bold').fontSize(7).text(mensagens.filter(Boolean).join('\n'), xProtocolo + 4, this.y + 12, {
            width: larguraProtocolo - 8,
            height: alturaChave - 14,
            align: 'center',
        });
        this.y += alturaChave;
    }

    private blocoTotais() {
        const { tot } = this.infMDFe;
        this.linha(24, [
            { label: 'QTD. CT-e', value: texto(tot?.qCTe) || '0', options: { align: 'center' } },
            { label: 'QTD. NF-e', value: texto(tot?.qNFe) || '0', options: { align: 'center' } },
            { label: 'QTD. MDF-e', value: texto(tot?.qMDFe) || '0', options: { align: 'center' } },
            { label: 'VALOR TOTAL DA CARGA (R$)', value: this.formatDecimal(tot?.vCarga), peso: 1.4, options: { align: 'center' } },
            { label: `PESO TOTAL (${this.getUnidadePeso()})`, value: this.formatDecimal(tot?.qCarga, 3, 4), peso: 1.2, options: { align: 'center' } },
        ]);
    }

    private blocoModal() {
        const modal = texto(this.infMDFe.ide.modal);
        const infModal: any = this.infMDFe.infModal ?? {};
        this.titulo(`INFORMAÇÕES DO MODAL ${DESCRICAO_MODAL[modal] ?? ''}`.trim());

        if (infModal.rodo) return this.modalRodoviario(infModal.rodo);
        if (infModal.aereo) return this.modalAereo(infModal.aereo);
        if (infModal.aquav) return this.modalAquaviario(infModal.aquav);
        if (infModal.ferrov) return this.modalFerroviario(infModal.ferrov);
    }

    private modalRodoviario(rodo: any) {
        const veic = rodo.veicTracao ?? {};
        const tipoTransp = DESCRICAO_TIPO_TRANSPORTADOR[texto(this.infMDFe.ide.tpTransp)] ?? '';
        const rntrc = texto(rodo.infANTT?.RNTRC);

        this.linha(24, [
            { label: 'PLACA', value: texto(veic.placa), options: { align: 'center', bold: true } },
            { label: 'UF', value: texto(veic.UF), peso: 0.5, options: { align: 'center' } },
            { label: 'RENAVAM', value: texto(veic.RENAVAM), options: { align: 'center' } },
            { label: 'TARA (KG)', value: this.formatDecimal(veic.tara, 0, 0), options: { align: 'center' } },
            { label: 'CAP. (KG)', value: veic.capKG ? this.formatDecimal(veic.capKG, 0, 0) : '', options: { align: 'center' } },
            { label: 'TIPO DE RODADO', value: DESCRICAO_TIPO_RODADO[texto(veic.tpRod)] ?? texto(veic.tpRod), peso: 1.3, options: { align: 'center' } },
            { label: 'TIPO DE CARROCERIA', value: DESCRICAO_TIPO_CARROCERIA[texto(veic.tpCar)] ?? texto(veic.tpCar), peso: 1.3, options: { align: 'center' } },
        ]);
        this.linha(24, [
            { label: 'RNTRC DO TRANSPORTADOR', value: rntrc, options: { align: 'center' } },
            { label: 'TIPO DE TRANSPORTADOR', value: tipoTransp, options: { align: 'center' } },
            { label: 'CÓD. AGENDAMENTO NO PORTO', value: texto(rodo.codAgPorto), options: { align: 'center' } },
            { label: 'CIOT', value: toArray(rodo.infANTT?.infCIOT).map((c: any) => texto(c.CIOT)).filter(Boolean).join(', '), peso: 1.4 },
        ]);

        const reboques = toArray<any>(rodo.veicReboque);
        if (reboques.length) {
            this.linha(24, [
                {
                    label: 'REBOQUES (PLACA / UF)',
                    value: reboques.map((r) => `${texto(r.placa)}${r.UF ? `/${r.UF}` : ''}`).join('   '),
                },
            ]);
        }

        const condutores = toArray<any>(veic.condutor);
        if (condutores.length) {
            const linhas = condutores.map((c) => `${this.formatDocumento(c.CPF)}  ${texto(c.xNome)}`);
            this.linha(Math.max(24, 12 + linhas.length * 9), [{ label: 'CONDUTORES (CPF / NOME)', value: linhas.join('\n'), options: { multiline: true, fontSize: 7.5 } }]);
        }

        const contratantes = toArray<any>(rodo.infANTT?.infContratante);
        if (contratantes.length) {
            const linhas = contratantes.map((c) => `${this.formatDocumento(c.CNPJ ?? c.CPF ?? c.idEstrangeiro)}${c.xNome ? `  ${texto(c.xNome)}` : ''}`);
            this.linha(Math.max(24, 12 + linhas.length * 9), [{ label: 'CONTRATANTES (DOCUMENTO / NOME)', value: linhas.join('\n'), options: { multiline: true, fontSize: 7.5 } }]);
        }

        const dispositivos = toArray<any>(rodo.infANTT?.valePed?.disp);
        if (dispositivos.length) {
            const linhas = dispositivos.map(
                (d) => `Fornecedor ${this.formatDocumento(d.CNPJForn)}  Resp. pgto ${this.formatDocumento(d.CNPJPg ?? d.CPFPg)}  Comprovante ${texto(d.nCompra)}  R$ ${this.formatDecimal(d.vValePed)}`
            );
            this.linha(Math.max(24, 12 + linhas.length * 9), [{ label: 'VALE-PEDÁGIO', value: linhas.join('\n'), options: { multiline: true, fontSize: 7 } }]);
        }
    }

    private modalAereo(aereo: any) {
        this.linha(24, [
            { label: 'NACIONALIDADE DA AERONAVE', value: texto(aereo.nac), options: { align: 'center' } },
            { label: 'MARCA DE MATRÍCULA', value: texto(aereo.matr), options: { align: 'center' } },
            { label: 'Nº DO VOO', value: texto(aereo.nVoo), options: { align: 'center' } },
            { label: 'DATA DO VOO', value: this.formatDate(aereo.dVoo), options: { align: 'center' } },
            { label: 'AERÓDROMO DE EMBARQUE', value: texto(aereo.cAerEmb), options: { align: 'center' } },
            { label: 'AERÓDROMO DE DESTINO', value: texto(aereo.cAerDes), options: { align: 'center' } },
        ]);
    }

    private modalAquaviario(aquav: any) {
        this.linha(24, [
            { label: 'IRIN DA EMBARCAÇÃO', value: texto(aquav.irin), options: { align: 'center' } },
            { label: 'EMBARCAÇÃO', value: [aquav.cEmbar, aquav.xEmbar].map(texto).filter(Boolean).join(' - '), peso: 2 },
            { label: 'Nº DA VIAGEM', value: texto(aquav.nViag), options: { align: 'center' } },
            { label: 'TIPO DE NAVEGAÇÃO', value: texto(aquav.tpNav) === '1' ? 'CABOTAGEM' : texto(aquav.tpNav) === '0' ? 'INTERIOR' : '', options: { align: 'center' } },
        ]);
        this.linha(24, [
            { label: 'PORTO DE EMBARQUE', value: texto(aquav.cPrtEmb), options: { align: 'center' } },
            { label: 'PORTO DE DESTINO', value: texto(aquav.cPrtDest), options: { align: 'center' } },
            { label: 'PORTO DE TRANSBORDO', value: texto(aquav.prtTrans), options: { align: 'center' } },
        ]);
        const terminais = [
            ...toArray<any>(aquav.infTermCarreg).map((t) => `Carreg.: ${texto(t.cTermCarreg)} ${texto(t.xTermCarreg)}`),
            ...toArray<any>(aquav.infTermDescarreg).map((t) => `Descarreg.: ${texto(t.cTermDescarreg)} ${texto(t.xTermDescarreg)}`),
        ];
        if (terminais.length) {
            this.linha(Math.max(24, 12 + terminais.length * 9), [{ label: 'TERMINAIS', value: terminais.join('\n'), options: { multiline: true, fontSize: 7.5 } }]);
        }
    }

    private modalFerroviario(ferrov: any) {
        const trem = ferrov.trem ?? {};
        this.linha(24, [
            { label: 'PREFIXO DO TREM', value: texto(trem.xPref), options: { align: 'center' } },
            { label: 'ORIGEM', value: texto(trem.xOri), options: { align: 'center' } },
            { label: 'DESTINO', value: texto(trem.xDest), options: { align: 'center' } },
            { label: 'QTD. DE VAGÕES', value: texto(trem.qVag), options: { align: 'center' } },
            { label: 'DATA/HORA LIBERAÇÃO', value: this.formatDate(trem.dhTrem, 'dd/MM/yyyy HH:mm'), options: { align: 'center' } },
        ]);

        const vagoes = toArray<any>(ferrov.vag);
        if (!vagoes.length) return;
        const colunas = [
            { titulo: 'SEQ.', largura: 0.07 },
            { titulo: 'SÉRIE', largura: 0.1 },
            { titulo: 'Nº VAGÃO', largura: 0.18 },
            { titulo: 'TIPO', largura: 0.15 },
            { titulo: 'PESO BC (TON)', largura: 0.17 },
            { titulo: 'PESO REAL (TON)', largura: 0.17 },
            { titulo: 'TU (TON)', largura: 0.16 },
        ];
        this.tabela(
            colunas,
            vagoes.map((v, i) => [texto(v.nSeq) || String(i + 1), texto(v.serie), texto(v.nVag), texto(v.tpVag), this.formatDecimal(v.pesoBC, 3, 3), this.formatDecimal(v.pesoR, 3, 3), this.formatDecimal(v.TU, 3, 3)])
        );
    }

    /** Tabela simples com cabeçalho repetido nas quebras de página. */
    private tabela(colunas: Array<{ titulo: string; largura: number }>, linhas: string[][]) {
        const alturaLinha = 11;
        const desenharCabecalho = () => {
            let x = MARGEM;
            colunas.forEach((c) => {
                const w = LARGURA * c.largura;
                this.traco();
                this.doc.rect(x, this.y, w, alturaLinha).fillAndStroke('#f2f2f2', '#1c1c1c');
                this.doc.fillColor('black').font('Helvetica-Bold').fontSize(5.5).text(c.titulo, x + 2, this.y + 3, { width: w - 4, lineBreak: false, ellipsis: true });
                x += w;
            });
            this.y += alturaLinha;
        };
        this.garantirEspaco(alturaLinha * 2);
        desenharCabecalho();
        linhas.forEach((linha) => {
            if (this.y + alturaLinha > LIMITE_INFERIOR) {
                this.doc.addPage();
                desenharCabecalho();
            }
            let x = MARGEM;
            linha.forEach((valor, i) => {
                const w = LARGURA * colunas[i].largura;
                this.traco(0.5);
                this.doc.rect(x, this.y, w, alturaLinha).stroke();
                this.doc.fillColor('black').font('Helvetica').fontSize(7).text(valor, x + 2, this.y + 2.5, { width: w - 4, lineBreak: false, ellipsis: true });
                x += w;
            });
            this.y += alturaLinha;
        });
    }

    private blocoSegurosLacres() {
        const seguros = toArray<any>(this.infMDFe.seg);
        if (seguros.length) {
            this.titulo('SEGURO DA CARGA');
            this.tabela(
                [
                    { titulo: 'RESPONSÁVEL PELO SEGURO', largura: 0.26 },
                    { titulo: 'CNPJ/CPF RESP.', largura: 0.17 },
                    { titulo: 'SEGURADORA', largura: 0.22 },
                    { titulo: 'CNPJ SEGURADORA', largura: 0.17 },
                    { titulo: 'Nº APÓLICE', largura: 0.08 },
                    { titulo: 'Nº AVERBAÇÃO', largura: 0.10 },
                ],
                seguros.map((s) => [
                    DESCRICAO_RESP_SEGURO[texto(s.infResp?.respSeg)] ?? '',
                    this.formatDocumento(s.infResp?.CNPJ ?? s.infResp?.CPF),
                    texto(s.infSeg?.xSeg),
                    this.formatDocumento(s.infSeg?.CNPJ),
                    texto(s.nApol),
                    toArray(s.nAver).map(texto).join(', '),
                ])
            );
        }

        const lacres = [
            ...toArray<any>(this.infMDFe.lacres).map((l) => texto(l.nLacre)),
            ...toArray<any>((this.infMDFe.infModal as any)?.rodo?.lacRodo).map((l) => texto(l.nLacre)),
        ].filter(Boolean);
        if (lacres.length) {
            this.linha(24, [{ label: 'LACRES', value: lacres.join(', ') }]);
        }
    }

    private blocoObservacoes() {
        const observacoes = this.getObservacoes();
        if (!observacoes) return;
        this.titulo('OBSERVAÇÕES');
        const altura = Math.min(120, Math.max(24, 14 + Math.ceil(observacoes.length / 150) * 9));
        this.linha(altura, [{ label: 'INFORMAÇÕES ADICIONAIS', value: observacoes, options: { multiline: true, fontSize: 7 } }]);
    }

    private blocoDocumentos() {
        const grupos = this.getDocumentos().filter((g) => g.documentos.length > 0);
        this.titulo('DOCUMENTOS FISCAIS VINCULADOS AO MANIFESTO');
        if (!grupos.length) {
            this.linha(18, [{ label: 'DOCUMENTOS', value: 'Nenhum documento vinculado.' }]);
            return;
        }
        const alturaLinha = 10.5;
        const larguraColuna = LARGURA / 2;

        grupos.forEach((grupo) => {
            this.garantirEspaco(alturaLinha * 3);
            this.doc.rect(MARGEM, this.y, LARGURA, alturaLinha + 1).fillAndStroke('#f7f7f7', '#1c1c1c');
            this.doc.fillColor('black').font('Helvetica-Bold').fontSize(7).text(`MUNICÍPIO DE DESCARGA: ${grupo.municipio}`, MARGEM + 3, this.y + 2.5, { width: LARGURA - 6, lineBreak: false, ellipsis: true });
            this.y += alturaLinha + 1;

            for (let i = 0; i < grupo.documentos.length; i += 2) {
                if (this.y + alturaLinha > LIMITE_INFERIOR) {
                    this.doc.addPage();
                }
                [grupo.documentos[i], grupo.documentos[i + 1]].forEach((documento, coluna) => {
                    const x = MARGEM + coluna * larguraColuna;
                    this.traco(0.5);
                    this.doc.rect(x, this.y, larguraColuna, alturaLinha).stroke();
                    if (documento) {
                        this.doc.fillColor('black').font('Helvetica-Bold').fontSize(6.5).text(documento.tipo, x + 3, this.y + 2.7, { width: 26, lineBreak: false });
                        this.doc.font('Helvetica').fontSize(6.5).text(this.formatChave(documento.chave), x + 30, this.y + 2.7, { width: larguraColuna - 33, lineBreak: false });
                    }
                });
                this.y += alturaLinha;
            }
        });
    }

    private rodape() {
        // O rodapé fica na área da margem inferior: sem isso o pdfkit criaria páginas extras.
        this.doc.removeAllListeners('pageAdded');
        const { start, count } = this.doc.bufferedPageRange();
        for (let i = start; i < start + count; i++) {
            this.doc.switchToPage(i);
            this.doc.page.margins.bottom = 0;
            this.doc.save();
            this.doc.fillColor('#555555').font('Helvetica').fontSize(6);
            this.doc.text(`DAMDFE - Página ${i - start + 1} de ${count}`, MARGEM, 826, { width: LARGURA, align: 'right', lineBreak: false });
            this.doc.restore();
            this.marcaDagua();
        }
    }

    // ---------------------------------------------------------------- saída

    async generatePDF() {
        try {
            await this.generateBarcode(this.chave);
            await this.generateQRCode(this.getQrCodeUrl());

            const stream = fs.createWriteStream(this.outputPath);
            const finalizado = new Promise<void>((resolve, reject) => {
                stream.on('finish', resolve);
                stream.on('error', reject);
            });
            this.doc.pipe(stream);

            this.y = MARGEM;
            this.doc.on('pageAdded', () => this.cabecalhoContinuacao());

            this.blocoCabecalho();
            this.blocoTotais();
            this.blocoModal();
            this.blocoSegurosLacres();
            this.blocoObservacoes();
            this.blocoDocumentos();

            this.rodape();
            this.doc.end();
            await finalizado;

            return {
                message: `  DAMDFE Gerado em '${this.outputPath}'`,
                success: true,
            };
        } catch (error: any) {
            throw new Error(`Erro ao gerar DAMDFE: ${error.message}`);
        }
    }
}

function isMdfeXmlInput(params: MDFeGerarDamdfeProps | MDFeGerarDamdfeFromXmlProps): params is MDFeGerarDamdfeFromXmlProps {
    return typeof (params as MDFeGerarDamdfeFromXmlProps).xml === 'string';
}

function normalizeDamdfeParams(params: MDFeGerarDamdfeProps | MDFeGerarDamdfeFromXmlProps): MDFeGerarDamdfeProps {
    if (!isMdfeXmlInput(params)) return params;

    const { xml, chave: chaveOverride, protMDFe, forceTransmitida, ...rest } = params;
    const { data, chave } = new XmlParser().convertXmlMdfeProcToJson(xml);

    return {
        ...rest,
        data: {
            ...(data as unknown as MDFeGerarDamdfeProps['data']),
            ...(protMDFe ? { protMDFe } : {}),
            ...(forceTransmitida !== undefined ? { forceTransmitida } : {}),
        },
        chave: chaveOverride || chave,
    };
}

/**
 * Gera DAMDFE (Documento Auxiliar do Manifesto Eletrônico de Documentos Fiscais).
 *
 * Aceita tanto o JSON do padrão da lib (`MDFeGerarDamdfeProps`) quanto o XML
 * autorizado em string (`MDFeGerarDamdfeFromXmlProps`, campo `xml`); neste
 * último caso, o XML (`mdfeProc`) é convertido em JSON antes de gerar o PDF.
 *
 * @param params - Parâmetros para geração do DAMDFE.
 * @returns Promise com o resultado da geração do PDF.
 */
export async function MDFE_GerarDamdfe(params: MDFeGerarDamdfeProps | MDFeGerarDamdfeFromXmlProps) {
    const normalized = normalizeDamdfeParams(params);
    const damdfe = new MDFeGerarDamdfe(normalized);
    return await damdfe.generatePDF();
}

export { MDFeGerarDamdfe };
