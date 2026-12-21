/*
 * This file is part of NFeWizard-io.
 *
 * NFeWizard-io is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * NFeWizard-io is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with NFeWizard-io. If not, see <https://www.gnu.org/licenses/>.
 */
import bwipjs from 'bwip-js';
import path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import fs from 'fs';
import { ICMS, IPI, DetProd, Ide, Dest, Emit, Total, Transp, InfAdic, Vol, ProtNFe, NFEGerarDanfeProps, Cobr } from '@nfewizard/types/nfe';
import { format, parseISO } from 'date-fns';
import PDFDocument from 'pdfkit';
import { ValidaCPFCNPJ } from '@nfewizard/shared';
import { consolidarVolumes } from './utils/consolidarVolumes';
import { getCstOrCsosn } from './utils/getCstOrCsosn';
import { MARGENS_PAISAGEM, renderPaisagem } from './NFEDanfePaisagem';
import { CampoTotalRtc, documentoTemRtc, getIssqn, getItemRtc, getLinhasIcmsOpcionais, getTotaisRtc, TotaisRtc } from './utils/getRtcValues';

// Suporte para módulos ES
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Caminho das fontes relativo ao pacote instalado
// Rollup faz bundle em dist/index.mjs, então dist/ -> ../resources/
const fontDir = path.resolve(__dirname, '../resources/fonts/ARIAL.TTF');
const fontDirBold = path.resolve(__dirname, '../resources/fonts/ARIALBD.TTF');


class NFeGerarDanfe {
    data: NFEGerarDanfeProps['data'];
    chave: string;
    enviada: boolean;
    outputPath: string;
    documento: ValidaCPFCNPJ;
    protNFe: ProtNFe | undefined;
    det: DetProd | DetProd[];
    ide: Ide;
    dest: Dest | undefined;
    emit: Emit;
    total: Total;
    transp: Transp;
    infAdic: InfAdic | undefined;
    cobr: Cobr | undefined;
    faturaOffset: number;
    /** Espaço extra da linha "Código do Regime Tributário" no quadro do emitente (NT 2026.010 §4.2) */
    crtOffset: number;
    /** Espaço extra do bloco "Total do IBS / CBS / IS" (NT 2026.010 §4.1) */
    rtcTotOffset: number;
    /** Espaço extra das linhas facultativas do ICMS e do quadro do ISSQN */
    opcionaisOffset = 0;
    totaisRtc: TotaisRtc | null;
    /** Linhas facultativas do Total do ICMS/IPI (FCP, DIFAL, monofásico) e quadro do ISSQN, só no leiaute RTC */
    linhasIcmsOpcionais: CampoTotalRtc[][] = [];
    issqn: CampoTotalRtc[] | null = null;
    /** Usa o leiaute de itens da NT 2026.010 quando o XML traz IBS/CBS/IS */
    usarLeiauteRtc: boolean;
    /** tpImp=2 com dados da Reforma Tributária: leiaute paisagem da NT 2026.010 */
    paisagem = false;
    exibirMarcaDaguaDanfe?: boolean;
    doc: InstanceType<typeof PDFDocument>;
    barcodeBuffer: Buffer | null = null;

    constructor(props: NFEGerarDanfeProps) {
        const { data, chave, outputPath } = props;

        this.data = data;
        this.chave = chave.trim();
        this.outputPath = outputPath;
        this.enviada = false;
        this.documento = new ValidaCPFCNPJ();
        this.protNFe = data.protNFe;

        const nfeData = Array.isArray(data.NFe) ? data.NFe[0] : data.NFe;
        const { det, ide, emit, dest, total, transp, infAdic, cobr } = nfeData.infNFe;

        this.det = det;
        this.ide = ide;
        this.emit = emit;
        this.total = total;
        this.transp = transp;
        this.infAdic = infAdic;
        this.cobr = cobr;
        // Espaço vertical reservado para a seção FATURA / DUPLICATAS (título + bandas)
        if (cobr?.dup) {
            const dups = Array.isArray(cobr.dup) ? cobr.dup : [cobr.dup];
            const rows = Math.ceil(dups.filter(Boolean).length / 7);
            this.faturaOffset = rows > 0 ? 7 + rows * 23 : 0;
        } else {
            this.faturaOffset = 0;
        }
        this.crtOffset = emit.CRT !== undefined && emit.CRT !== null && String(emit.CRT) !== '' ? 23 : 0;
        this.totaisRtc = getTotaisRtc(total);
        this.rtcTotOffset = this.totaisRtc ? 7 + (this.totaisRtc.monofasicos.length > 0 ? 46 : 23) : 0;
        this.usarLeiauteRtc = documentoTemRtc(det, total);
        if (this.usarLeiauteRtc) {
            this.linhasIcmsOpcionais = getLinhasIcmsOpcionais(total);
            this.issqn = getIssqn(total, emit);
            this.opcionaisOffset = this.linhasIcmsOpcionais.length * 23 + (this.issqn ? 30 : 0);
        }
        if (dest) this.dest = dest;

        if (this.protNFe?.infProt.nProt) {
            this.enviada = true;
        }

        this.paisagem = this.usarLeiauteRtc && String(ide.tpImp) === '2';

        // Área útil ignorando margem à direita (22.68) e esquerda (5.67) = 566.93
        this.doc = new PDFDocument({
            margins: this.paisagem ? MARGENS_PAISAGEM : { top: 22, right: 22.68, bottom: 12, left: 5.67 },
            size: 'a4', // 595.28 * 841.89
            bufferPages: true,
            layout: this.paisagem ? 'landscape' : 'portrait',
            font: 'Times-Roman',
        });
    }

    async generateBarcode(data: string): Promise<Buffer | null> {
        try {
            const pngBuffer = await bwipjs.toBuffer({
                bcid: 'code128',
                text: data,
                scaleX: 4,
                height: 14,
                includetext: false,
            });
            this.barcodeBuffer = pngBuffer; // Armazena o buffer na instância
            return pngBuffer; // Retorna o buffer
        } catch (err) {
            console.error('Erro ao gerar código de barras:', err);
            this.barcodeBuffer = null;
            return null;
        }
    }

    setLineStyle(lineWidth: number, strokeColor: string) {
        this.doc.lineWidth(lineWidth).strokeColor(strokeColor).fill('black');
    }

    drawHeader(isFirstPage: boolean) {
        if (isFirstPage) {
            this._buildGuia();
            this._buildSeparator();
            this._buildHeader(52);
        } else {
            this._buildHeader(0);
        }
        // this.doc.moveDown();
    }

    drawFooter() {
        this._buildFooter();
    }

    formatDecimal(value: string | number | undefined | null, minimumFractionDigits = 2, maximumFractionDigits = 2): string {
        const valueText = String(value ?? '0').trim();
        const normalizedValue = valueText.includes(',') ? valueText.replace(/\./g, '').replace(',', '.') : valueText;
        const parsedValue = parseFloat(normalizedValue);
        const numericValue = Number.isNaN(parsedValue) ? 0 : parsedValue;

        return numericValue.toLocaleString('pt-BR', {
            minimumFractionDigits,
            maximumFractionDigits,
        });
    }

    _buildGuia() {
        const { top, left } = this.doc.page.margins;
        this.setLineStyle(0.75, '#1c1c1c');

        /** TOP LEFT */
        this.doc.rect(left, top, 470, 21).stroke();
        this.doc.fontSize(5).text(`RECEBEMOS DE ${this.emit.xNome} OS PRODUTOS / SERVIÇOS CONSTANTES DA NOTA FISCAL INDICADO AO LADO`, 10, 26, {
            characterSpacing: 0.5
        });
        this.doc.fontSize(6).text(`EMISSÃO: ${format(new Date(this.ide.dhEmi), 'dd-MM-yyyy')} -  DEST. / REM.: ${this.dest?.xNome || ''}  -  VALOR TOTAL: R$ ${this.formatDecimal(this.total.ICMSTot.vNF)}`, 10, 33.5, {
            characterSpacing: 0.5
        });
        /** RIGHT */
        this.doc.rect(left + 470, top, 96.93, 42).stroke();
        this.doc.fontSize(11).text(`NF-e`, 480, 27, {
            characterSpacing: 1.5,
            align: 'center'
        });
        this.doc.fontSize(8.8).font('Times-Bold').text(`Nº ${String(this.ide.nNF).padStart(2, '0')}`, 480, 40.5, { 
            characterSpacing: 1.5,
            align: 'center',
        });
        this.doc.fontSize(8.5).font('Times-Roman').text(`SÉRIE ${this.ide.serie.padStart(3, '0')}`, 480, 53, {
            characterSpacing: 1.5,
            align: 'center',
        });
        /** BOTTON LEFT */
        this.doc.rect(left, top + 21, 75, 21).stroke();
        this.doc.fontSize(5).text(`DATA DE RECEBIMENTO`, 10, 46.5, {
            characterSpacing: 0.5,
        });
        /** BOTTON RIGHT */
        this.doc.rect(left + 75, top + 21, 395, 21).stroke();
        this.doc.fontSize(5).text(`IDENTIFICAÇÃO E ASSINATURA DO RECEBEDOR`, 75 + 10, 46.5, {
            characterSpacing: 0.5
        });
    }

    _buildSeparator() {
        const { left, right } = this.doc.page.margins;
        const pageWidth = 595.28; // Largura da página A4 em pontos

        // Calcule a largura da linha, considerando as margens esquerda e direita
        const lineWidth = pageWidth - left - right;

        // Desenhe a linha
        this.doc.moveTo(left, 69) // Início da linha
            .lineTo(left + lineWidth, 69) // Fim da linha
            .lineWidth(1) // Espessura da linha
            .dash(1.5, { space: 1.5 }) // Estilo pontilhado
            .strokeColor('black') // Cor da linha
            .stroke(); // Desenhar a linha

        this.doc.undash();
    }

    _buildHeader(pos: number) {
        const { top, left } = this.doc.page.margins;
        const page = this.doc.bufferedPageRange();
        const CNPJCPF = this.emit.CNPJCPF?.toString()
        const CNPJ = this.emit.CNPJ?.toString()
        const CPF = this.emit.CPF?.toString()
        const documento = this.documento.mascaraCnpjCpf(CNPJCPF || CNPJ || CPF || '')
        this.setLineStyle(0.75, '#1c1c1c');

        const topIdentificacao_1 = top + pos;
        const identificationJoined = `\nCEP: ${this.emit.enderEmit.CEP} - ${this.emit.enderEmit.xBairro} - ${this.emit.enderEmit.UF}\nTEL: ${this.emit.enderEmit.fone} - FAX: ${this.emit.enderEmit.fone}`

        /** IDENTIFICACAO EMITENTE */
        const _buildIdentificacaoEmit = () => {
            this.doc.rect(left, topIdentificacao_1, 197.5, 98).stroke();
            this.doc.fontSize(5).text(`IDENTIFICAÇÃO DO EMITENTE`, 10, topIdentificacao_1 + 3.5, {
                characterSpacing: 0.5,
            });
            this.doc.fontSize(8).font('Times-Bold').text(this.emit.xNome, 35, topIdentificacao_1 + 14, {
                characterSpacing: 1,
                width: 170,
                lineBreak: true,
                lineGap: 4
            });
            this.doc.fontSize(7).font('Times-Roman').text(`${this.emit.enderEmit.xLgr}, ${this.emit.enderEmit.nro} ${this.emit.xFant ? `- ${this.emit.xFant}` : ''}`, 10, topIdentificacao_1 + 44, {
                characterSpacing: 1,
                width: 181,
                lineBreak: true,
                lineGap: 2,
                continued: true
            }).text(identificationJoined);
        }

        /** IDENTIFICACAO NFe */
        const _buildIdentificacaoDanfe = () => {
            this.doc.rect(left + 197.5, topIdentificacao_1, 112.7, 98).stroke();
            this.doc.fontSize(12).font('Times-Bold').text(`DANFE`, 203, topIdentificacao_1 + 8, {
                characterSpacing: 1.5,
                width: 112.7,
                align: 'center'
            });
            this.doc.fontSize(6).text(`DOCUMENTO AUXILIAR DA NOTA FISCAL ELETRÔNICA`, 215, topIdentificacao_1 + 20, {
                characterSpacing: 0.5,
                width: 95,
                align: 'left',
                lineGap: 2,
            });
            this.doc.fontSize(8).font('Times-Roman').text(`0 - ENTRADA`, 217, topIdentificacao_1 + 40, {
                characterSpacing: 0.5,
                align: 'left',
            });
            this.doc.fontSize(8).text(`1 - SAÍDA`, 217, topIdentificacao_1 + 50, {
                characterSpacing: 0.5,
                align: 'left',
            });
            this.doc.rect(left + 275, topIdentificacao_1 + 38, 18, 18).stroke();
            this.doc.fontSize(14).font('Times-Bold').text(String(this.ide.tpNF), left + 280, topIdentificacao_1 + 42.5);
            this.doc.fontSize(8.8).text(`Nº ${String(this.ide.nNF).padStart(2, '0')}`, 208, topIdentificacao_1 + 65, {
                characterSpacing: 1,
            });
            this.doc.fontSize(10).font('Times-Roman').text(`fl. ${page.start + 1}/${page.count}`, 240, topIdentificacao_1 + 65, {
                characterSpacing: 1.5,
                width: 112.7,
                align: 'center'
            });
            this.doc.fontSize(8.8).text(`SÉRIE ${this.ide.serie.padStart(3, '0')}`, 208, topIdentificacao_1 + 78, {
                characterSpacing: 1.5,
                width: 112.7,
                align: 'center'
            });
        }

        /** IDENTIFICACAO NFe (Barcode e Chave) */
        const _buildIdentificacaoNFe = () => {
            this.doc.rect(left + 310.2, topIdentificacao_1, 256.73, 35).stroke();
            if (this.barcodeBuffer) { // Verifica se o buffer do barcode existe
                this.doc.image(this.barcodeBuffer, left + 323.5, topIdentificacao_1 + 3, { width: 230, height: 30 });
            } else {
                this.doc.fontSize(8).fillColor('red').text('Erro ao carregar barcode', left + 316, topIdentificacao_1 + 12, {
                    width: 256.73, align: 'center'
                });
            }

            if (Number(this.ide.tpAmb) !== 2 && !this.enviada && !this.data.forceTransmitida) {
                this.doc.fontSize(14).font('Times-Bold').fillColor('red').text('NF-E NÃO ENVIADA PARA SEFAZ', left + 316, topIdentificacao_1 + 12, {
                    characterSpacing: 1,
                    width: 256.73,
                });
            }
            this.setLineStyle(0.75, '#1c1c1c')
            this.doc.rect(left + 310.2, topIdentificacao_1 + 35, 256.73, 23).stroke();
            this.doc.fontSize(5).font('Times-Roman').text(`CHAVE DE ACESSO`, left + 314, topIdentificacao_1 + 38, {
                characterSpacing: 0.5,
            });
            this.doc.fontSize(6).text(this.chave, left + 310.2, topIdentificacao_1 + 47, {
                characterSpacing: 1,
                width: 256.73,
                align: 'center'
            });

            this.doc.rect(left + 310.2, topIdentificacao_1 + 58, 256.73, 40).stroke();
            if (Number(this.ide.tpAmb) === 2 || this.enviada) {
                this.doc.fontSize(6.5).text('Consulta de autenticidade no portal nacional da NF-e', left + 310.2, topIdentificacao_1 + 65, {
                    characterSpacing: 0.5,
                    width: 256.73,
                    align: 'center'
                });
                this.doc.fontSize(6.5).text('www.nfe.fazenda.gov.br/portal', left + 310.2, topIdentificacao_1 + 75, {
                    characterSpacing: 0.5,
                    width: 256.73,
                    align: 'center'
                });
                this.doc.fontSize(6.5).text('ou no site da Sefaz Autorizadora', left + 310.2, topIdentificacao_1 + 85, {
                    characterSpacing: 0.5,
                    width: 256.73,
                    align: 'center'
                });
            }

            this.doc.rect(left, topIdentificacao_1 + 98, 310.2, 23).stroke();
            this.doc.fontSize(5).text('NATUREZA DE OPERAÇÃO', left + 4, topIdentificacao_1 + 102, {
                characterSpacing: 0.5,
            });
            this.doc.fontSize(8).text(this.ide.natOp, left + 4, topIdentificacao_1 + 112, {
                characterSpacing: 1,
            });

            this.doc.rect(left + 310.2, topIdentificacao_1 + 98, 256.73, 23).stroke();
            if (Number(this.ide.tpAmb) === 2 || this.enviada) {
                let dhRecbto = '';
                if (this.protNFe?.infProt.dhRecbto) {
                    dhRecbto = format(new Date(this.protNFe?.infProt.dhRecbto), 'dd/MM/yyyy HH:mm:ss')
                }
                const xProtNfe = `${String(this.protNFe?.infProt.nProt || '')} ${dhRecbto}`;
                this.doc.fontSize(5).text('PROTOCOLO DE AUTORIZAÇÃO DE USO', left + 314.2, topIdentificacao_1 + 102, {
                    characterSpacing: 0.5,
                });
                this.doc.fontSize(8).text(xProtNfe, left + 314.2, topIdentificacao_1 + 112, {
                    characterSpacing: 1,
                });
            }
        }

        /** IDENTIFICACAO PESSOA */
        const _buildIdentificacaoPessoa = () => {
            this.doc.rect(left, topIdentificacao_1 + 121, 189.5, 23).stroke();
            this.doc.fontSize(5).text('INSCRIÇÃO ESTADUAL', left + 4, topIdentificacao_1 + 125, {
                characterSpacing: 0.5,
            });
            this.doc.fontSize(8).text(String(this.emit.IE || ''), left + 5, topIdentificacao_1 + 135, {
                characterSpacing: 1,
            });

            this.doc.rect(left + 189.5, topIdentificacao_1 + 121, 187.93, 23).stroke();
            this.doc.fontSize(5).text('INSCRIÇÃO ESTADUAL DO SUBST. TRIB.', left + 193.5, topIdentificacao_1 + 125, {
                characterSpacing: 0.5,
            });
            this.doc.fontSize(8).text(String(this.emit.IEST || ''), left + 194.5, topIdentificacao_1 + 135, {
                characterSpacing: 1,
            });

            this.doc.rect(left + 377.43, topIdentificacao_1 + 121, 189.5, 23).stroke();
            this.doc.fontSize(5).text('CNPJ / CPF', left + 381.43, topIdentificacao_1 + 125, {
                characterSpacing: 0.5,
            });
            this.doc.fontSize(8).text(documento, left + 386.43, topIdentificacao_1 + 135, {
                characterSpacing: 1,
            });
        }

        /** CÓDIGO DO REGIME TRIBUTÁRIO (NT 2026.010 §4.2) — somente na primeira página */
        const _buildRegimeTributario = () => {
            if (pos === 0 || this.crtOffset === 0) return;
            const crtDesc: Record<string, string> = {
                '1': '1 - SIMPLES NACIONAL',
                '2': '2 - SIMPLES NACIONAL - EXCESSO DE SUBLIMITE DE RECEITA BRUTA',
                '3': '3 - REGIME NORMAL',
                '4': '4 - MEI',
            };
            const crt = String(this.emit.CRT);
            this.doc.rect(left, topIdentificacao_1 + 144, 283.46, 23).stroke();
            this.doc.fontSize(5).font('Times-Roman').text('CÓDIGO DO REGIME TRIBUTÁRIO', left + 4, topIdentificacao_1 + 148, {
                characterSpacing: 0.5,
            });
            this.doc.fontSize(8).text(crtDesc[crt] || crt, left + 5, topIdentificacao_1 + 158, {
                characterSpacing: 1,
                width: 276,
                lineBreak: false,
                ellipsis: true,
            });
            // Área reservada, sem conteúdo até que NT futura publique a tag/ID de origem da informação
            this.doc.rect(left + 283.46, topIdentificacao_1 + 144, 283.47, 23).stroke();
            this.doc.fontSize(5).text('TIPO DE REGIME DE APURAÇÃO DO IBS E DA CBS', left + 287.46, topIdentificacao_1 + 148, {
                characterSpacing: 0.5,
            });
        }

        _buildIdentificacaoEmit();
        _buildIdentificacaoDanfe();
        _buildIdentificacaoNFe();
        _buildIdentificacaoPessoa();
        _buildRegimeTributario();
    }

    _buildDestinatario() {
        const { top, left } = this.doc.page.margins;
        const docDest = this.documento.mascaraCnpjCpf(this.dest?.CNPJCPF || this.dest?.CNPJ || this.dest?.CPF || '')
        this.setLineStyle(0.75, '#1c1c1c');
        const topDestinatario = top + 90 + this.crtOffset;

        const _buildDestPessoa = () => {
            this.doc.rect(left, topDestinatario + 120, 398, 23).stroke();
            let xNome = 'NF-E EMITIDA EM AMBIENTE DE HOMOLOGACAO - SEM VALOR FISCAL';
            if (Number(this.ide.tpAmb) !== 2) {
                xNome = String(this.dest?.xNome || '');
            }
            this.doc.fontSize(5).font('Times-Roman').text('NOME / RAZÃO SOCIAL', left + 4, topDestinatario + 125, {
                characterSpacing: 0.5,
            });
            this.doc.fontSize(8).text(xNome, left + 5, topDestinatario + 135, {
                characterSpacing: 1,
            });

            this.doc.rect(left + 398, topDestinatario + 120, 94, 23).stroke();
            this.doc.fontSize(5).text('CNPJ / CPF', left + 402, topDestinatario + 125, {
                characterSpacing: 0.5,
            });
            this.doc.fontSize(8).text(docDest, left + 403, topDestinatario + 135, {
                characterSpacing: 1,
            });

            this.doc.rect(left + 492, topDestinatario + 120, 74.3, 23).stroke();
            this.doc.fontSize(5).text('DATA DA EMISSÃO', left + 496, topDestinatario + 125, {
                characterSpacing: 0.5,
            });
            this.doc.fontSize(8).text(format(new Date(this.ide.dhEmi), 'dd-MM-yyyy'), left + 497, topDestinatario + 135, {
                characterSpacing: 1,
            });
        }
        const _buildDestLogradouro = () => {
            this.doc.rect(left, topDestinatario + 143, 320, 23).stroke();
            this.doc.fontSize(5).text('ENDEREÇO', left + 4, topDestinatario + 148, {
                characterSpacing: 0.5,
            });
            this.doc.fontSize(8).text(`${this.dest?.enderDest?.xLgr  || ''}, ${this.dest?.enderDest?.nro  || ''}`, left + 5, topDestinatario + 158, {
                characterSpacing: 1,
            });

            this.doc.rect(left + 320, topDestinatario + 143, 118.5, 23).stroke();
            this.doc.fontSize(5).text('BAIRRO / DISTRITO', left + 324, topDestinatario + 148, {
                characterSpacing: 0.5,
            });

            const bairroText = String(this.dest?.enderDest?.xBairro || '');
            const bairroCharLimit = 22;
            const bairroMaxWidthForText = 110; // Largura útil para o texto dentro da célula
            const defaultBairroFontSize = 8;
            const reducedBairroFontSize = 5.5;
            const defaultBairroCharSpacing = 1;
            const reducedBairroCharSpacing = 0.25;

            let fontSizeToUse = defaultBairroFontSize;
            let charSpacingToUse = defaultBairroCharSpacing;

            if (bairroText.length > bairroCharLimit) {
                fontSizeToUse = reducedBairroFontSize;
                charSpacingToUse = reducedBairroCharSpacing;
            }

            // Cálculo de Y para tentar alinhar (pode precisar de ajuste fino)
            const textLineHeight = this.doc.currentLineHeight(); // Altura da linha com fontSizeToUse
            const cellContentYBase = topDestinatario + 158; // Linha de base original
            const cellHeightForText = 23 - 5 - 5; // Altura da célula - padding label - padding inferior
            let yPosForBairro = cellContentYBase; 
            // Ajuste simples para tentar centralizar um pouco se a linha for mais baixa que o espaço
            if (textLineHeight < cellHeightForText) {
                 yPosForBairro = cellContentYBase - ((cellHeightForText - textLineHeight) / 2) + (textLineHeight*0.3) ; // ajuste
            }
             // Ajuste fino para alinhar com os outros campos na mesma linha Y
            yPosForBairro = topDestinatario + 158; // Reset para a mesma linha Y dos outros campos

            this.doc.font('Times-Roman').fontSize(fontSizeToUse);

            this.doc.text(bairroText, left + 320 + 3, yPosForBairro, { // Padding X de 3pt
                characterSpacing: charSpacingToUse,
                width: bairroMaxWidthForText,
                lineBreak: false,
                ellipsis: true,
            });

            this.doc.font('Times-Roman').fontSize(8);
            
            this.doc.rect(left + 438.5, topDestinatario + 143, 53.5, 23).stroke();
            this.doc.fontSize(5).text('CEP', left + 442.5, topDestinatario + 148, {
                characterSpacing: 0.5,
            });
            this.doc.fontSize(8).text(String(this.dest?.enderDest?.CEP  || ''), left + 443.5, topDestinatario + 158, {
                characterSpacing: 1,
            });

            this.doc.rect(left + 492, topDestinatario + 143, 74.3, 23).stroke();
            this.doc.fontSize(5).text('DATA SAÍDA / ENTRADA', left + 496, topDestinatario + 148, {
                characterSpacing: 0.5,
            });
            this.doc.fontSize(8).text(this.ide.dhSaiEnt ? format(new Date(this.ide.dhSaiEnt), 'dd-MM-yyyy') : '', left + 497, topDestinatario + 158, {
                characterSpacing: 1,
            });
        }
        const _buildDestEndereco = () => {
            this.doc.rect(left, topDestinatario + 166, 246.5, 23).stroke();
            this.doc.fontSize(5).text('MUNICÍPIO', left + 4, topDestinatario + 171, {
                characterSpacing: 0.5,
            });
            this.doc.fontSize(8).text(String(this.dest?.enderDest?.xMun || ''), left + 5, topDestinatario + 181, {
                characterSpacing: 1,
            });

            this.doc.rect(left + 246.5, topDestinatario + 166, 113, 23).stroke();
            this.doc.fontSize(5).text('FONE / FAX', left + 250.5, topDestinatario + 171, {
                characterSpacing: 0.5,
            });
            this.doc.fontSize(8).text(this.dest?.enderDest?.fone  || '', left + 250.5, topDestinatario + 181, {
                characterSpacing: 1,
            });

            this.doc.rect(left + 359.5, topDestinatario + 166, 40, 23).stroke();
            this.doc.fontSize(5).text('UF', left + 363.5, topDestinatario + 171, {
                characterSpacing: 0.5,
            });
            this.doc.fontSize(8).text(String(this.dest?.enderDest?.UF || ''), left + 363.5, topDestinatario + 181, {
                characterSpacing: 1,
            });

            this.doc.rect(left + 399.5, topDestinatario + 166, 92.5, 23).stroke();
            this.doc.fontSize(5).text('INSCRIÇÃO ESTADUAL', left + 403.5, topDestinatario + 171, {
                characterSpacing: 0.5,
            });
            this.doc.fontSize(8).text(String(this.dest?.IE || ''), left + 403.5, topDestinatario + 181, {
                characterSpacing: 1,
            });

            this.doc.rect(left + 492, topDestinatario + 166, 74.3, 23).stroke();
            this.doc.fontSize(5).text('HORA DA SAÍDA', left + 496, topDestinatario + 171, {
                characterSpacing: 0.5,
            });
            this.doc.fontSize(8).text(this.ide.dhSaiEnt ? format(new Date(this.ide.dhSaiEnt), 'HH:mm') : '', left + 497, topDestinatario + 181, {
                characterSpacing: 1,
            });
        }

        this.doc.fontSize(6).font('Times-Bold').text('DESTINATÁRIO / REMETENTE', left, topDestinatario + 114, {
            characterSpacing: 0.5,
        });
        _buildDestPessoa();
        _buildDestLogradouro();
        _buildDestEndereco();

    }

    _buildFatura() {
        if (!this.cobr?.dup) {
            return;
        }
        const { top, left } = this.doc.page.margins;
        this.setLineStyle(0.75, '#1c1c1c');
        const dups = (Array.isArray(this.cobr.dup) ? this.cobr.dup : [this.cobr.dup]).filter(Boolean);
        if (dups.length === 0) {
            return;
        }
        const perRow = 7;
        const usableWidth = 566.93;
        const bandH = 23;
        const topFatura = top + 283 + this.crtOffset;
        const formatVenc = (d?: string) => {
            if (!d)
                return '';
            try {
                return format(parseISO(String(d)), 'dd/MM/yyyy');
            }
            catch {
                return String(d);
            }
        };
        const formatValor = (v?: number | string) => parseFloat(String(v ?? '0')).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        this.doc.fontSize(6).font('Times-Bold').fillColor('black').text('FATURA / DUPLICATAS', left, topFatura, {
            characterSpacing: 0.5,
        });
        const bandTop = topFatura + 7;
        const totalRows = Math.ceil(dups.length / perRow);
        for (let r = 0; r < totalRows; r++) {
            const start = r * perRow;
            const count = Math.min(perRow, dups.length - start);
            // Distribui as células pela largura total da seção
            const cellW = usableWidth / count;
            const y = bandTop + r * bandH;
            for (let c = 0; c < count; c++) {
                const i = start + c;
                const x = left + c * cellW;
                const dup = dups[i];
                this.doc.rect(x, y, cellW, bandH).stroke();
                this.doc.font('Times-Roman').fontSize(5).text(`Núm. ${dup?.nDup || (i + 1)}`, x + 3, y + 2.5, {
                    characterSpacing: 0.3, width: cellW - 5, lineBreak: false,
                });
                this.doc.fontSize(5).text(`Venc. ${formatVenc(dup?.dVenc)}`, x + 3, y + 9, {
                    characterSpacing: 0.3, width: cellW - 5, lineBreak: false,
                });
                this.doc.fontSize(5).text(`Valor ${formatValor(dup?.vDup)}`, x + 3, y + 15.5, {
                    characterSpacing: 0.3, width: cellW - 5, lineBreak: false,
                });
            }
        }
    }

    _builCalculoImposto() {
        const { top, left } = this.doc.page.margins;
        this.setLineStyle(0.75, '#1c1c1c');
        const topDestinatario = top + 173 + this.faturaOffset + this.crtOffset;

        const _buildCalcImposto = () => {
            /** LINHA 1 */
            this.doc.rect(left, topDestinatario + 120, 86, 23).stroke();
            this.doc.fontSize(5).font('Times-Roman').text('BASE DE CÁLCULO DO ICMS', left + 4, topDestinatario + 125, {
                characterSpacing: 0.5,
            });
            this.doc.fontSize(8).text(this.formatDecimal(this.total.ICMSTot.vBC), left - 8, topDestinatario + 135, {
                characterSpacing: 1,
                align: 'right',
                width: 86
            });
            this.doc.rect(left + 86, topDestinatario + 120, 79, 23).stroke();
            this.doc.fontSize(5).text('VALOR DO ICMS', left + 90, topDestinatario + 125, {
                characterSpacing: 0.5,
            });
            this.doc.fontSize(8).text(this.formatDecimal(this.total.ICMSTot.vICMS), left + 86 - 16, topDestinatario + 135, {
                characterSpacing: 1,
                align: 'right',
                width: 86
            });
            this.doc.rect(left + 165, topDestinatario + 120, 79, 23).stroke();
            this.doc.fontSize(5).text('BASE CÁLC. ICMS SUBST', left + 169, topDestinatario + 125, {
                characterSpacing: 0.5,
            });
            this.doc.fontSize(8).text(this.formatDecimal(this.total.ICMSTot.vBCST), left + 165 - 16, topDestinatario + 135, {
                characterSpacing: 1,
                align: 'right',
                width: 86
            });
            this.doc.rect(left + 244, topDestinatario + 120, 79, 23).stroke();
            this.doc.fontSize(5).text('VALOR DO ICMS SUBST.', left + 248, topDestinatario + 125, {
                characterSpacing: 0.5,
            });
            this.doc.fontSize(8).text(this.formatDecimal(this.total.ICMSTot.vST), left + 244 - 16, topDestinatario + 135, {
                characterSpacing: 1,
                align: 'right',
                width: 86
            });
            this.doc.rect(left + 323, topDestinatario + 120, 91, 23).stroke();
            this.doc.fontSize(5).text('VALOR APROX. DOS TRIBUTOS', left + 327, topDestinatario + 125, {
                characterSpacing: 0.5,
            });
            this.doc.fontSize(8).text(this.formatDecimal(this.total.ICMSTot.vTotTrib), left + 323 - 6, topDestinatario + 135, {
                characterSpacing: 1,
                align: 'right',
                width: 86
            });
            this.doc.rect(left + 414, topDestinatario + 120, 152.93, 23).fillAndStroke('#DDDDDD', '#1c1c1c');
            this.setLineStyle(0.75, '#1c1c1c');
            this.doc.fontSize(5).text('VALOR TOTAL DOS PRODUTOS', left + 418, topDestinatario + 125, {
                characterSpacing: 0.5,
            });
            this.doc.fontSize(8).text(this.formatDecimal(this.total.ICMSTot.vProd), left + 480 - 8, topDestinatario + 135, {
                characterSpacing: 1,
                align: 'right',
                width: 86
            });

            /** LINHA 2 */
            this.doc.rect(left, topDestinatario + 143, 86, 23).stroke();
            this.doc.fontSize(5).text('VALOR DO FRETE', left + 4, topDestinatario + 148, {
                characterSpacing: 0.5,
            });
            this.doc.fontSize(8).text(this.formatDecimal(this.total.ICMSTot.vFrete), left - 8, topDestinatario + 158, {
                characterSpacing: 1,
                align: 'right',
                width: 86
            });

            this.doc.rect(left + 86, topDestinatario + 143, 79, 23).stroke();
            this.doc.fontSize(5).text('VALOR DO SEGURO', left + 90, topDestinatario + 148, {
                characterSpacing: 0.5,
            });
            this.doc.fontSize(8).text(this.formatDecimal(this.total.ICMSTot.vSeg), left + 86 - 16, topDestinatario + 158, {
                characterSpacing: 1,
                align: 'right',
                width: 86
            });
            this.doc.rect(left + 165, topDestinatario + 143, 79, 23).stroke();
            this.doc.fontSize(5).text('DESCONTO', left + 169, topDestinatario + 148, {
                characterSpacing: 0.5,
            });
            this.doc.fontSize(8).text(this.formatDecimal(this.total.ICMSTot.vDesc), left + 165 - 16, topDestinatario + 158, {
                characterSpacing: 1,
                align: 'right',
                width: 86
            });
            this.doc.rect(left + 244, topDestinatario + 143, 79, 23).stroke();
            this.doc.fontSize(5).text('OUTRAS DESP. ACESS.', left + 248, topDestinatario + 148, {
                characterSpacing: 0.5,
            });
            this.doc.fontSize(8).text(this.formatDecimal(this.total.ICMSTot.vOutro), left + 244 - 16, topDestinatario + 158, {
                characterSpacing: 1,
                align: 'right',
                width: 86
            });
            this.doc.rect(left + 323, topDestinatario + 143, 91, 23).stroke();
            this.doc.fontSize(5).text('VALOR DO IPI', left + 327, topDestinatario + 148, {
                characterSpacing: 0.5,
            });
            this.doc.fontSize(8).text(this.formatDecimal(this.total.ICMSTot.vIPI), left + 323 - 6, topDestinatario + 158, {
                characterSpacing: 1,
                align: 'right',
                width: 86
            });
            this.doc.rect(left + 414, topDestinatario + 143, 152.93, 23).fillAndStroke('#DDDDDD', '#1c1c1c');
            this.setLineStyle(0.75, '#1c1c1c');
            this.doc.fontSize(5).text('VALOR TOTAL DA NOTA', left + 418, topDestinatario + 148, {
                characterSpacing: 0.5,
            });
            this.doc.fontSize(8).text(this.formatDecimal(this.total.ICMSTot.vNF), left + 480 - 8, topDestinatario + 158, {
                characterSpacing: 1,
                align: 'right',
                width: 86
            });
        }

        this.doc.fontSize(6).font('Times-Bold').text('CÁLCULO DO IMPOSTO', left, topDestinatario + 114, {
            characterSpacing: 0.5,
        });
        _buildCalcImposto();

        /** Linhas facultativas do Total do ICMS/IPI (NT 2026.010 §4.4): FCP, DIFAL e ICMS monofásico */
        const drawLinha = (campos: CampoTotalRtc[], y: number) => {
            const cellW = 566.93 / 4;
            campos.forEach((campo, j) => {
                const x = left + j * cellW;
                this.doc.rect(x, y, cellW, 23).stroke();
                this.doc.fontSize(campo.rotulo.length > 28 ? 4.2 : 5).font('Times-Roman').text(campo.rotulo, x + 4, y + 5, {
                    characterSpacing: 0.3,
                    width: cellW - 6,
                    lineBreak: false,
                });
                const texto = campo.valor === undefined || campo.valor === null || campo.valor === '' ? '' : this.formatDecimal(campo.valor);
                this.doc.fontSize(8).text(texto, x, y + 13, {
                    characterSpacing: 1,
                    align: 'right',
                    width: cellW - 4,
                });
            });
        };
        this.linhasIcmsOpcionais.forEach((linha, i) => drawLinha(linha, topDestinatario + 166 + i * 23));
        const icmsExtra = this.linhasIcmsOpcionais.length * 23;

        /** TOTAL DO IBS / CBS / IS (NT 2026.010 §4.1) — logo após o total do ICMS/IPI */
        const _buildTotalRtc = () => {
            if (!this.totaisRtc) return;
            const topRtc = topDestinatario + 169 + icmsExtra;
            const cellW = 566.93 / 4;
            this.doc.fontSize(6).font('Times-Bold').text('TOTAL DO IBS / CBS / IS', left, topRtc, {
                characterSpacing: 0.5,
            });
            const linhas = [this.totaisRtc.principais];
            if (this.totaisRtc.monofasicos.length > 0) linhas.push(this.totaisRtc.monofasicos);
            linhas.forEach((campos, i) => {
                const y = topRtc + 6 + i * 23;
                campos.forEach((campo, j) => {
                    const x = left + j * cellW;
                    this.doc.rect(x, y, cellW, 23).stroke();
                    this.doc.fontSize(campo.rotulo.length > 28 ? 4.2 : 5).font('Times-Roman').text(campo.rotulo, x + 4, y + 5, {
                        characterSpacing: 0.3,
                        width: cellW - 6,
                        lineBreak: false,
                    });
                    this.doc.fontSize(8).text(this.formatDecimal(campo.valor), x, y + 13, {
                        characterSpacing: 1,
                        align: 'right',
                        width: cellW - 4,
                    });
                });
            });
        }
        _buildTotalRtc();

        /** CÁLCULO DO ISSQN (NT 2026.010 §4.4) — só quando o XML traz ISSQNtot */
        if (this.issqn) {
            const topIssqn = topDestinatario + 169 + icmsExtra + this.rtcTotOffset;
            this.doc.fontSize(6).font('Times-Bold').text('CÁLCULO DO ISSQN', left, topIssqn, {
                characterSpacing: 0.5,
            });
            const campos = this.issqn.map((c, i) => i === 0 ? { ...c, valor: c.valor } : c);
            const cellW = 566.93 / 4;
            campos.forEach((campo, j) => {
                const x = left + j * cellW;
                this.doc.rect(x, topIssqn + 6, cellW, 23).stroke();
                this.doc.fontSize(5).font('Times-Roman').text(campo.rotulo, x + 4, topIssqn + 11, { characterSpacing: 0.3, width: cellW - 6, lineBreak: false });
                // a inscrição municipal é texto; os demais campos são valores
                const texto = j === 0 ? String(campo.valor ?? '') : (campo.valor === undefined || campo.valor === '' ? '' : this.formatDecimal(campo.valor));
                this.doc.fontSize(8).text(texto, x, topIssqn + 19, { characterSpacing: 1, align: j === 0 ? 'left' : 'right', width: cellW - 4 });
            });
        }

    }

    _builTransporte() {
        const { top, left } = this.doc.page.margins;
        this.setLineStyle(0.75, '#1c1c1c');
        const topDestinatario = top + 233 + this.faturaOffset + this.crtOffset + this.rtcTotOffset + this.opcionaisOffset;

        const getModFrete = () => {
            // * 0=Contratação do Frete por conta do Remetente (CIF)
            // * 1=Contratação do Frete por conta do Destinatário (FOB)
            // * 2=Contratação do Frete por conta de Terceiros
            // * 3=Transporte Próprio por conta do Remetente
            // * 4=Transporte Próprio por conta do Destinatário
            // * 9=Sem Ocorrência de Transporte. (Atualizado na NT 2016/002)
            const modFrete = parseInt(String(this.transp.modFrete));
            switch (modFrete) {
                case 0:
                    return `${modFrete} - REMETENTE`;
                case 1:
                    return `${modFrete} - DESTINATÁRIO`;
                case 2:
                    return `${modFrete} - TERCEIROS`;
                case 3:
                    return `${modFrete} - REMETENTE`;
                case 4:
                    return `${modFrete} - DESTINATÁRIO`;
                case 9:
                    return `${modFrete} - SEM FRETE`;
                default:
                    return '';
            }
        }

        const _buildVolumeTransporte = () => {
            if (this.transp.vol) {
                /** Posição da primeira linha */
                const topTrnasport = topDestinatario + 166;
                const topTrnasportTitle = topDestinatario + 171;
                const topTrnasportValue = topDestinatario + 181;

                const createVolume = (vol: Vol) => {
                    this.doc.rect(left, topTrnasport, 68.5, 23).stroke();
                    this.doc.fontSize(5).text('QUANTIDADE', left + 4, topTrnasportTitle, {
                        characterSpacing: 0.5,
                    });
                    this.doc.fontSize(8).text(String(vol?.qVol || ''), left - 8, topTrnasportValue, {
                        characterSpacing: 1,
                        align: 'right',
                        width: 68.5
                    });
                    this.doc.rect(left + 68.5, topTrnasport, 100.5, 23).stroke();
                    this.doc.fontSize(5).text('ESPÉCIE', left + 72.5, topTrnasportTitle, {
                        characterSpacing: 0.5,
                    });
                    this.doc.fontSize(8).text(String(vol?.esp || ''), left + 73.5, topTrnasportValue, {
                        characterSpacing: 1,
                    });
                    this.doc.rect(left + 169, topTrnasport, 100.5, 23).stroke();
                    this.doc.fontSize(5).text('MARCA', left + 173, topTrnasportTitle, {
                        characterSpacing: 0.5,
                    });
                    this.doc.fontSize(8).text(String(vol?.marca || ''), left + 174, topTrnasportValue, {
                        characterSpacing: 1,
                    });
                    this.doc.rect(left + 269.5, topTrnasport, 100.5, 23).stroke();
                    this.doc.fontSize(5).text('NUMERAÇÃO', left + 273.5, topTrnasportTitle, {
                        characterSpacing: 0.5,
                    });
                    this.doc.fontSize(8).text(String(vol?.nVol || ''), left + 274.5, topTrnasportValue, {
                        characterSpacing: 1,
                    });
                    this.doc.rect(left + 370, topTrnasport, 102.6, 23).stroke();
                    this.doc.fontSize(5).text('PESO BRUTO', left + 374, topTrnasportTitle, {
                        characterSpacing: 0.5,
                    });
                    this.doc.fontSize(8).text(vol?.pesoB ? this.formatDecimal(vol.pesoB, 3, 3) : '', left + 375, topTrnasportValue, {
                        characterSpacing: 1,
                    });
                    //96,43
                    this.doc.rect(left + 472.5, topTrnasport, 94.43, 23).stroke();
                    this.doc.fontSize(5).text('PESO LÍQUIDO', left + 474.5, topTrnasportTitle, {
                        characterSpacing: 0.5,
                    });
                    this.doc.fontSize(8).text(vol?.pesoL ? this.formatDecimal(vol.pesoL, 3, 3) : '', left + 475.5, topTrnasportValue, {
                        characterSpacing: 1,
                    });
                };

                const volume = Array.isArray(this.transp.vol) ? consolidarVolumes(this.transp.vol) : this.transp.vol;
                if (volume) createVolume(volume);

            }

        }

        const _buildCalcImposto = () => {
            const documento = this.documento.mascaraCnpjCpf(this.transp.transporta?.CNPJCPF || this.transp.transporta?.CNPJ || this.transp.transporta?.CPF || '');
            /** LINHA 1 */
            this.doc.rect(left, topDestinatario + 120, 248.5, 23).stroke();
            this.doc.fontSize(5).font('Times-Roman').text('RAZÃO SOCIAL', left + 4, topDestinatario + 125, {
                characterSpacing: 0.5,
            });
            this.doc.fontSize(8).text(this.transp.transporta?.xNome || '', left + 5, topDestinatario + 135, {
                characterSpacing: 1,
                width: 246
            });
            this.doc.rect(left + 248.5, topDestinatario + 120, 90, 23).stroke();
            this.doc.fontSize(5).text('FRETE POR CONTA', left + 252.5, topDestinatario + 125, {
                characterSpacing: 0.5,
            });
            this.doc.fontSize(8).text(getModFrete(), left + 253.5, topDestinatario + 135, {
                characterSpacing: 1,
            });
            this.doc.rect(left + 338.5, topDestinatario + 120, 50, 23).stroke();
            this.doc.fontSize(5).text('CÓDIGO ANTT', left + 342.5, topDestinatario + 125, {
                characterSpacing: 0.5,
            });
            this.doc.fontSize(8).text(this.transp?.veicTransp?.RNTC || '', left + 343.5, topDestinatario + 135, {
                characterSpacing: 1,
            });
            this.doc.rect(left + 388.5, topDestinatario + 120, 62, 23).stroke();
            this.doc.fontSize(5).text('PLACA DO VEÍCULO', left + 391.5, topDestinatario + 125, {
                characterSpacing: 0.5,
            });
            this.doc.fontSize(8).text(this.transp?.veicTransp?.placa || '', left + 393.5, topDestinatario + 135, {
                characterSpacing: 1,
            });
            this.doc.rect(left + 450.5, topDestinatario + 120, 22, 23).stroke();
            this.doc.fontSize(5).text('UF', left + 454.5, topDestinatario + 125, {
                characterSpacing: 0.5,
            });
            this.doc.fontSize(8).text(this.transp?.transporta?.UF || '', left + 455.5, topDestinatario + 135, {
                characterSpacing: 1,
            });
            this.doc.rect(left + 472.5, topDestinatario + 120, 94.43, 23).stroke();
            this.doc.fontSize(5).text('CNPJ / CPF', left + 476.5, topDestinatario + 125, {
                characterSpacing: 0.5,
            });
            this.doc.fontSize(8).text(documento, left + 477.5, topDestinatario + 135, {
                characterSpacing: 1,
            });

            /** LINHA 2 */
            this.doc.rect(left, topDestinatario + 143, 338.5, 23).stroke();
            this.doc.fontSize(5).text('ENDEREÇO', left + 4, topDestinatario + 148, {
                characterSpacing: 0.5,
            });
            this.doc.fontSize(8).text(this.transp.transporta?.xEnder || '', left + 4, topDestinatario + 158, {
                characterSpacing: 1,
            });
            this.doc.rect(left + 338.5, topDestinatario + 143, 112, 23).stroke();
            this.doc.fontSize(5).text('MUNICÍPIO', left + 342.5, topDestinatario + 148, {
                characterSpacing: 0.5,
            });
            this.doc.fontSize(8).text(this.transp.transporta?.xMun || '', left + 343.5, topDestinatario + 158, {
                characterSpacing: 1,
            });
            this.doc.rect(left + 450.5, topDestinatario + 143, 22, 23).stroke();
            this.doc.fontSize(5).text('UF', left + 454.5, topDestinatario + 148, {
                characterSpacing: 0.5,
            });
            this.doc.fontSize(8).text(this.transp?.transporta?.UF || '', left + 455.5, topDestinatario + 158, {
                characterSpacing: 1,
            });
            this.doc.rect(left + 472.5, topDestinatario + 143, 94.43, 23).stroke();
            this.doc.fontSize(5).text('INSCRIÇÃO ESTADUAL', left + 476.5, topDestinatario + 148, {
                characterSpacing: 0.5,
            });
            this.doc.fontSize(8).text(this.transp?.transporta?.IE || '', left + 476.5, topDestinatario + 158, {
                characterSpacing: 1,
            });
        }

        this.doc.fontSize(6).font('Times-Bold').text('TRANSPORTADOR / VOLUMES TRANSPORTADOS', left, topDestinatario + 114, {
            characterSpacing: 0.5,
        });
        _buildCalcImposto();
        _buildVolumeTransporte();

    }

    _buildProdutos() {
        if (this.usarLeiauteRtc) {
            this._buildProdutosRtc();
            return;
        }
        const { left } = this.doc.page.margins;
        this.setLineStyle(0.75, '#1c1c1c');

        this.doc.fontSize(6).font('Times-Bold').fillColor('black').text('DADOS DO PRODUTO / SERVIÇOS', left, 452 + this.faturaOffset + this.crtOffset + this.rtcTotOffset + this.opcionaisOffset, {
            characterSpacing: 0.5,
        });

        const tableTop = 458 + this.faturaOffset + this.crtOffset + this.rtcTotOffset + this.opcionaisOffset;
        const defaultItemHeight = 15;
        let y = tableTop;
        let currentPage = 0;

        const header = (top: number) => {
            this.doc.rect(left, top, 40, defaultItemHeight).fillAndStroke('#DDDDDD', '#1c1c1c');
            this.setLineStyle(0.75, '#1c1c1c');
            this.doc.font('Times-Roman').fontSize(5.7).text('CÓDIGO DO PROD. / SERV', left, top + 2.8, {
                width: 40,
                align: 'center',
            });
            this.doc.rect(left + 40, top, 138, defaultItemHeight).fillAndStroke('#DDDDDD', '#1c1c1c');
            this.setLineStyle(0.75, '#1c1c1c');
            this.doc.text('DESCRIÇÃO DO PRODUTO / SERVIÇO', left + 40, top + 5.9, {
                width: 138,
                align: 'center'
            });
            this.doc.rect(left + 178, top, 30, defaultItemHeight).fillAndStroke('#DDDDDD', '#1c1c1c');
            this.setLineStyle(0.75, '#1c1c1c');
            this.doc.text('NCM / SH', left + 178, top + 5.9, {
                width: 30,
                align: 'center'
            });
            this.doc.rect(left + 208, top, 17, defaultItemHeight).fillAndStroke('#DDDDDD', '#1c1c1c');
            this.setLineStyle(0.75, '#1c1c1c');
            this.doc.font('Times-Roman').fontSize(5.7).text('CST/\nCSOSN', left + 208, top + 2.8, {
                width: 17,
                align: 'center'
            });
            this.doc.rect(left + 225, top, 28, defaultItemHeight).fillAndStroke('#DDDDDD', '#1c1c1c');
            this.setLineStyle(0.75, '#1c1c1c');
            this.doc.text('CFOP', left + 225, top + 5.9, {
                width: 28,
                align: 'center'
            });
            this.doc.rect(left + 253, top, 23, defaultItemHeight).fillAndStroke('#DDDDDD', '#1c1c1c');
            this.setLineStyle(0.75, '#1c1c1c');
            this.doc.text('UNID.', left + 253, top + 5.9, {
                width: 23,
                align: 'center'
            });
            this.doc.rect(left + 276, top, 25, defaultItemHeight).fillAndStroke('#DDDDDD', '#1c1c1c');
            this.setLineStyle(0.75, '#1c1c1c');
            this.doc.text('QUANT.', left + 276, top + 5.9, {
                width: 25,
                align: 'center'
            });
            this.doc.rect(left + 301, top, 37.23, defaultItemHeight).fillAndStroke('#DDDDDD', '#1c1c1c');
            this.setLineStyle(0.75, '#1c1c1c');
            this.doc.text('VALOR UNITÁRIO', left + 301, top + 2.9, {
                width: 37.23,
                align: 'center'
            });
            this.doc.rect(left + 338.23, top, 39.23, defaultItemHeight).fillAndStroke('#DDDDDD', '#1c1c1c');
            this.setLineStyle(0.75, '#1c1c1c');
            this.doc.text('VALOR DESCONTO', left + 338.23, top + 2.9, {
                width: 39.23,
                align: 'center'
            });
            this.doc.rect(left + 377.46, top, 33.23, defaultItemHeight).fillAndStroke('#DDDDDD', '#1c1c1c');
            this.setLineStyle(0.75, '#1c1c1c');
            this.doc.text('VALOR LIQUIDO', left + 377.46, top + 2.9, {
                width: 33.23,
                align: 'center'
            });
            this.doc.rect(left + 410.69, top, 38, defaultItemHeight).fillAndStroke('#DDDDDD', '#1c1c1c');
            this.setLineStyle(0.75, '#1c1c1c');
            this.doc.text('BASE CÁLC. ICMS', left + 413.8, top + 2.9, {
                width: 32,
                align: 'center'
            });
            this.doc.rect(left + 448.69, top, 35, defaultItemHeight).fillAndStroke('#DDDDDD', '#1c1c1c');
            this.setLineStyle(0.75, '#1c1c1c');
            this.doc.text('VALOR I.C.M.S.', left + 448.69, top + 2.9, {
                width: 35,
                align: 'center'
            });
            this.doc.rect(left + 483.69, top, 38, defaultItemHeight).fillAndStroke('#DDDDDD', '#1c1c1c');
            this.setLineStyle(0.75, '#1c1c1c');
            this.doc.text('VALOR I.P.I.', left + 490.69, top + 2.9, {
                width: 25,
                align: 'center'
            });
            this.doc.rect(left + 521.69, top, 45.2, 7.5).fillAndStroke('#DDDDDD', '#1c1c1c');
            this.setLineStyle(0.75, '#1c1c1c');
            this.doc.text('ALÍQUOTAS', left + 521.69, top + 2, {
                width: 45,
                align: 'center'
            });
            this.doc.rect(left + 521.69, top + 7.5, 22.5, 7.5).fillAndStroke('#DDDDDD', '#1c1c1c');
            this.setLineStyle(0.75, '#1c1c1c');
            this.doc.text('ICMS', left + 521.69, top + 9.5, {
                width: 22.5,
                align: 'center'
            });
            this.doc.rect(left + 544.19, top + 7.5, 22.75, 7.5).fillAndStroke('#DDDDDD', '#1c1c1c');
            this.setLineStyle(0.75, '#1c1c1c');
            this.doc.text('IPI', left + 544.19, top + 9.5, {
                width: 22.5,
                align: 'center'
            });
        };

        const row = (top: number, item: DetProd) => {
            const formatDecimal = this.formatDecimal.bind(this);

            function getValoresItem(ICMS: ICMS): {
                vBC: string,
                vICMS: string,
                pICMS: string
            } {
                 const chavesICMS: (keyof ICMS)[] = Object.keys(ICMS) as (keyof ICMS)[];

                const listaIcmsSemvBC = [
                    'ICMS02',
                    'ICMS15',
                    'ICMS30',
                    'ICMS40',
                    'ICMS53',
                    'ICMS60',
                    'ICMS61',
                    'ICMSST',
                    'ICMSSN101',
                    'ICMSSN102',
                    'ICMSSN201',
                    'ICMSSN202',
                    'ICMSSN500'
                ];
                const icmsSemvBC = listaIcmsSemvBC.includes(chavesICMS[0]);

                let vBC = '0,00';
                let vICMS = '0,00';
                let pICMS = '0,00';
                if (chavesICMS.length > 0) {
                 const tipoICMS = chavesICMS[0];
                    if (!icmsSemvBC) {
                        vBC = (ICMS[tipoICMS] as any).vBC;
                        vICMS = (ICMS[tipoICMS] as any).vICMS
                        pICMS = (ICMS[tipoICMS] as any).pICMS
                 return {
                            vBC: formatDecimal(vBC),
                            vICMS: formatDecimal(vICMS),
                            pICMS: formatDecimal(pICMS)
                 };
                    }
                }
                return { vBC, vICMS, pICMS };
            }
            function getValoresIPI(IPI: IPI | undefined): { vIPI: string, pIPI: string } {
                if (!IPI || !IPI.IPITrib) {
                    return {
                        vIPI: '0.00',
                        pIPI: '0.00'
                    }
                }

                let vIPI = formatDecimal(IPI.IPITrib.vIPI);
                let pIPI = formatDecimal(IPI.IPITrib.pIPI);
                return { vIPI, pIPI }
            }
            const CST = getCstOrCsosn(item.imposto.ICMS as ICMS);
            const { vIPI, pIPI } = getValoresIPI(item.imposto.IPI);
            const { vBC, vICMS, pICMS } = getValoresItem(item.imposto.ICMS as ICMS);

            const text = item.infAdProd ? `${item.prod.xProd || ''}\n${item.infAdProd}` : item.prod.xProd || '';
            const textHeight = this.doc.heightOfString(text, {
                width: 138,
                align: 'center'
            });

            const itemHeight = Math.max(defaultItemHeight, textHeight + 10); // 10 is padding

            this.setLineStyle(0.75, '#1c1c1c');
            this.doc.rect(left, top, 40, itemHeight).stroke();
            this.doc.font('Times-Roman').fontSize(6).text(item.prod.cProd || '', left + 2, top + 3, {
                width: 40,
            });

            this.doc.rect(left + 40, top, 138, itemHeight).stroke();
            this.doc.text(text, left + 43, top + 4, {
                width: 137,
            });

            this.doc.rect(left + 178, top, 30, itemHeight).stroke();
            this.doc.text(String(item.prod.NCM || ''), left + 178, top + 5.9, {
                width: 30,
                align: 'center'
            });

            this.doc.rect(left + 208, top, 17, itemHeight).stroke();
            this.doc.text(CST, left + 208, top + 5.9, {
                width: 17,
                align: 'center'
            });

            this.doc.rect(left + 225, top, 28, itemHeight).stroke();
            this.doc.text(String(item.prod.CFOP || ''), left + 225, top + 5.9, {
                width: 28,
                align: 'center'
            });

            this.doc.rect(left + 253, top, 23, itemHeight).stroke();
            this.doc.text(item.prod.uCom || item.prod.uTrib || '', left + 256, top + 5.9, {
                width: 23,
            });

            const quant = parseFloat(String(item.prod.qCom || item.prod.qTrib)).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 3 });
            this.doc.rect(left + 276, top, 25, itemHeight).stroke();
            this.doc.text(String(quant || ''), left + 274.5, top + 5.9, {
                width: 25,
                align: 'right'
            });

            const valUnit = parseFloat(String(item.prod.vUnCom || item.prod.vUnTrib || '0')).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
            this.doc.rect(left + 301, top, 37.23, itemHeight).stroke();
            this.doc.text(valUnit, left + 299.5, top + 5.9, {
                width: 37.23,
                align: 'right'
            });

            const valDesc = parseFloat(String(item.prod.vDesc || '0')).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
            this.doc.rect(left + 338.23, top, 39.23, itemHeight).stroke();
            this.doc.text(valDesc, left + 336.73, top + 5.9, {
                width: 39.23,
                align: 'right'
            });

            const valLiq = parseFloat(String(item.prod.vProd || '0')).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
            this.doc.rect(left + 377.46, top, 33.23, itemHeight).stroke();
            this.doc.text(valLiq, left + 375.96, top + 5.9, {
                width: 33.23,
                align: 'right'
            });

            this.doc.rect(left + 410.69, top, 38, itemHeight).stroke();
            this.doc.text(vBC, left + 409.19, top + 5.9, {
                width: 38,
                align: 'right'
            });

            this.doc.rect(left + 448.69, top, 35, itemHeight).stroke();
            this.doc.text(vICMS, left + 447.19, top + 5.9, {
                width: 35,
                align: 'right'
            });

            this.doc.rect(left + 483.69, top, 38, itemHeight).stroke();
            this.doc.text(vIPI, left + 482.19, top + 5.9, {
                width: 38,
                align: 'right'
            });

            this.doc.rect(left + 521.69, top, 22.5, itemHeight).stroke();
            this.doc.text(pICMS, left + 520.19, top + 5.9, {
                width: 22.5,
                align: 'right'
            });

            this.doc.rect(left + 544.19, top, 22.75, itemHeight).stroke();
            this.doc.text(pIPI, left + 542.69, top + 5.9, {
                width: 22.5,
                align: 'right'
            });

            return itemHeight;
        };

        header(tableTop);

        const createTable = (prod: DetProd) => {
            if (y + defaultItemHeight > this.doc.page.height - 160) {
                    this.doc.addPage();
                currentPage++;
                if (currentPage > 0) {
                    y = 185;
                    this.doc.fontSize(6).font('Times-Bold').fillColor('black').text('DADOS DO PRODUTO / SERVIÇOS', left, 175, {
                        characterSpacing: 0.5,
                    });
                    header(185);
                }
            }
            const itemHeight = row(y + 15, prod);
            y += itemHeight;
        }

        // Adicionando itens da tabela
        if (this.det instanceof Array) {
            for (let i = 0; i < this.det.length; i++) {
                const prod = this.det[i];
                createTable(prod);
            }
        } else {
            createTable(this.det);
        }
    }

    /**
     * Grade "Dados dos Produtos/Serviços" no leiaute da NT 2026.010 (modelo Vertical):
     * DESCRIÇÃO | CST/CFOP | QTD/UN | VLR UNIT | VLR TOTAL | BASES DE CÁLCULO | ALÍQUOTAS | VALOR DOS TRIBUTOS
     */
    _buildProdutosRtc() {
        const { left } = this.doc.page.margins;
        this.setLineStyle(0.75, '#1c1c1c');

        const cols = [
            { key: 'desc', w: 142, title: 'DESCRIÇÃO DO PRODUTO / SERVIÇO' },
            { key: 'cst', w: 50, title: 'CST /\nCFOP' },
            { key: 'qtd', w: 46, title: 'QTD / UN' },
            { key: 'unit', w: 46, title: 'VLR UNIT' },
            { key: 'total', w: 46, title: 'VLR TOTAL' },
            { key: 'bases', w: 78, title: 'BASES DE CÁLCULO' },
            { key: 'aliq', w: 78, title: 'ALÍQUOTAS' },
            { key: 'valores', w: 80.93, title: 'VALOR DOS TRIBUTOS' },
        ] as const;
        const xs: number[] = [];
        cols.reduce((acc, c) => { xs.push(acc); return acc + c.w; }, left);

        const defaultItemHeight = 15;
        const lineH = 6.6;
        const fmt = (v: unknown) => this.formatDecimal(v as any);
        const pct = (v: unknown) => `${this.formatDecimal(v as any)}%`;
        const linha = (rotulo: string, valor: string) => ({ rotulo, valor });

        const title = (y: number) => {
            this.doc.fontSize(6).font('Times-Bold').fillColor('black').text('DADOS DO PRODUTO / SERVIÇOS', left, y, {
                characterSpacing: 0.5,
            });
        };
        const header = (top: number) => {
            cols.forEach((c, i) => {
                this.doc.rect(xs[i], top, c.w, defaultItemHeight).fillAndStroke('#DDDDDD', '#1c1c1c');
                this.setLineStyle(0.75, '#1c1c1c');
                const duasLinhas = c.title.includes('\n');
                this.doc.font('Times-Roman').fontSize(5.7).text(c.title, xs[i], top + (duasLinhas ? 2.8 : 5.4), {
                    width: c.w,
                    align: 'center',
                });
            });
        };

        const montaCelulas = (item: DetProd) => {
            const rtc = getItemRtc(item.imposto);
            const icms = item.imposto.ICMS as ICMS | undefined;
            const CST = icms ? getCstOrCsosn(icms) : '';
            const ipi = item.imposto.IPI?.IPITrib as any;

            let vBC = '0,00', vICMS = '0,00', pICMS = '0,00';
            if (icms) {
                const grupo = Object.values(icms)[0] as any;
                if (grupo) {
                    vBC = fmt(grupo.vBC);
                    vICMS = fmt(grupo.vICMS);
                    pICMS = fmt(grupo.pICMS);
                }
            }

            const bases = [linha('ICMS', vBC)];
            const aliq = [linha('ICMS', `${pICMS}%`)];
            const valores = [linha('ICMS', vICMS)];

            if (rtc.temIBSCBS) {
                bases.push(linha('IBS/CBS', fmt(rtc.vBC)));
                aliq.push(linha('IBS UF', pct(rtc.pIBSUF)), linha('IBS MUN', pct(rtc.pIBSMun)), linha('CBS', pct(rtc.pCBS)));
                valores.push(linha('IBS UF', fmt(rtc.vIBSUF)), linha('IBS MUN', fmt(rtc.vIBSMun)), linha('CBS', fmt(rtc.vCBS)));
            }
            if (rtc.temIS) {
                bases.push(linha('IS', fmt(rtc.vBCIS)));
                aliq.push(linha('IS', pct(rtc.pIS)));
                valores.push(linha('IS', fmt(rtc.vIS)));
            }
            if (ipi) {
                bases.push(linha('IPI', fmt(ipi.vBC)));
                aliq.push(linha('IPI', pct(ipi.pIPI)));
                valores.push(linha('IPI', fmt(ipi.vIPI)));
            }

            const complementos = [
                item.prod.NCM ? `NCM ${item.prod.NCM}` : '',
                rtc.cClassTrib ? `cClassTrib ${rtc.cClassTrib}` : '',
            ].filter(Boolean).join('  ');
            const desc = [item.prod.xProd || '', item.infAdProd || '', complementos].filter(Boolean).join('\n');

            const quant = parseFloat(String(item.prod.qCom || item.prod.qTrib)).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 3 });
            return { desc, CST, bases, aliq, valores, quant };
        };

        const row = (top: number, item: DetProd) => {
            const c = montaCelulas(item);
            this.doc.font('Times-Roman').fontSize(6);
            const descH = this.doc.heightOfString(c.desc, { width: cols[0].w - 6 });
            const maxLinhas = Math.max(c.bases.length, c.aliq.length, c.valores.length);
            const itemHeight = Math.max(defaultItemHeight, descH + 8, maxLinhas * lineH + 6);

            cols.forEach((col, i) => this.doc.rect(xs[i], top, col.w, itemHeight).stroke());

            this.doc.fontSize(6);
            this.doc.text(c.desc, xs[0] + 3, top + 4, { width: cols[0].w - 6 });
            this.doc.text(`CST ${c.CST}\nCFOP ${item.prod.CFOP || ''}`, xs[1] + 2, top + 4, { width: cols[1].w - 4 });
            this.doc.text(`${c.quant}\n${item.prod.uCom || item.prod.uTrib || ''}`, xs[2], top + 4, { width: cols[2].w - 2, align: 'right' });
            const vUn = parseFloat(String(item.prod.vUnCom || item.prod.vUnTrib || '0'));
            this.doc.text(vUn.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }), xs[3], top + 4, { width: cols[3].w - 2, align: 'right' });
            this.doc.text(fmt(item.prod.vProd), xs[4], top + 4, { width: cols[4].w - 2, align: 'right' });

            const lista = (idx: number, linhas: { rotulo: string; valor: string }[]) => {
                linhas.forEach((l, n) => {
                    const y = top + 4 + n * lineH;
                    this.doc.text(l.rotulo, xs[idx] + 3, y, { width: cols[idx].w / 2, lineBreak: false });
                    this.doc.text(l.valor, xs[idx], y, { width: cols[idx].w - 3, align: 'right', lineBreak: false });
                });
            };
            lista(5, c.bases);
            lista(6, c.aliq);
            lista(7, c.valores);

            return itemHeight;
        };

        const tableTop = 458 + this.faturaOffset + this.crtOffset + this.rtcTotOffset + this.opcionaisOffset;
        let y = tableTop;

        const limite = this.doc.page.height - 160;
        const itens = Array.isArray(this.det) ? this.det : [this.det];

        const estimaAltura = (item: DetProd) => {
            const c = montaCelulas(item);
            this.doc.font('Times-Roman').fontSize(6);
            return Math.max(defaultItemHeight, this.doc.heightOfString(c.desc, { width: cols[0].w - 6 }) + 8, Math.max(c.bases.length, c.aliq.length, c.valores.length) * lineH + 6);
        };

        // Sem espaço para o primeiro item na página 1 (muitos quadros facultativos): a grade começa na página seguinte
        if (tableTop + 15 + estimaAltura(itens[0]) > limite) {
            this.doc.addPage();
            y = 185;
            title(175);
            header(185);
        } else {
            title(452 + this.faturaOffset + this.crtOffset + this.rtcTotOffset + this.opcionaisOffset);
            header(tableTop);
        }

        for (const item of itens) {
            // estima altura para decidir quebra de página antes de desenhar
            const c = montaCelulas(item);
            this.doc.font('Times-Roman').fontSize(6);
            const estimada = Math.max(defaultItemHeight, this.doc.heightOfString(c.desc, { width: cols[0].w - 6 }) + 8, Math.max(c.bases.length, c.aliq.length, c.valores.length) * lineH + 6);
            if (y + 15 + estimada > limite) {
                this.doc.addPage();
                y = 185;
                title(175);
                header(185);
            }
            y += row(y + 15, item);
        }
    }

    _buildFooter() {
        const { left } = this.doc.page.margins;

        this.setLineStyle(0.75, '#1c1c1c');
        const topDestinatario = 820.45 - 88.5;

        this.doc.fontSize(6).font('Times-Bold').text('DADOS ADICIONAIS', left, topDestinatario - 5, {
            characterSpacing: 0.5,
        });
        this.doc.rect(left, topDestinatario, 408, 95).stroke();
        this.doc.fontSize(5).font('Times-Roman').text('INFORMAÇÕES COMPLEMENTARES', 10, topDestinatario + 4.5, {
            characterSpacing: 0.5
        });
        this.doc.fontSize(8).text(this.infAdic?.infCpl || '', 13, topDestinatario + 13, {
            characterSpacing: 1,
            width: 400,
            height: 82,
            lineBreak: true,
        });
        this.doc.rect(left + 408, topDestinatario, 158.93, 95).stroke();
        this.doc.fontSize(5).text('RESERVADO AO FISCO', 408 + 10, topDestinatario + 4.5, {
            characterSpacing: 0.5
        });
        this.doc.fontSize(8).text(String(this.infAdic?.infAdFisco || ''), left + 408 + 10, topDestinatario + 13, {
            characterSpacing: 1,
            width: 138,
            height: 82,
            lineBreak: true,
        });

        if (this.exibirMarcaDaguaDanfe) {
            const topPosition = Number(Number(this.ide.tpAmb)) !== 2 ? topDestinatario + 38 : topDestinatario + 58;
            const leftPosition = Number(Number(this.ide.tpAmb)) !== 2 ? left + 150 : left + 100;
            this.doc.fontSize(26).font('Times-Bold').fillColor('#c7c7c7').text('NFeWizard-io', leftPosition, topPosition, {
                characterSpacing: 0.5,
            });
        }

        if (Number(Number(this.ide.tpAmb)) === 2) {
            this.doc.fontSize(14).font('Times-Bold').fillColor('grey').text('AMBIENTE DE HOMOLOGAÇÃO - NF-E SEM VALOR FISCAL', left + 100, topDestinatario + 45, {
                characterSpacing: 1
            });
        }
        // .rotate(45, { origin: [0, 0] })
    }

    async generatePDF(exibirMarcaDaguaDanfe?: boolean) {
        try {
            this.exibirMarcaDaguaDanfe = exibirMarcaDaguaDanfe ?? true
            const chave = this.chave

            await this.generateBarcode(chave);

            this.doc.pipe(fs.createWriteStream(this.outputPath));

            if (this.paisagem) {
                renderPaisagem(this);
                this.doc.end();
                return {
                    message: `  DANFE Gerada em '${this.outputPath}'`,
                    success: true,
                };
            }

            this.drawHeader(true);

            this._buildDestinatario();
            this._buildFatura();
            this._builCalculoImposto();
            this._builTransporte();

            this.doc.on('pageAdded', () => {
                this.drawHeader(false);
            });
            this.drawFooter();
            this.doc.on('pageAdded', () => {
                this.drawFooter();
            });

            this._buildProdutos();
            this.doc.end();

            return {
                message: `  DANFE Gerada em '${this.outputPath}'`,
                success: true,
            };
        } catch (error: any) {
            throw new Error(`Erro ao gerar DANFE: ${error.message}`);
        }
    }
}

export { NFeGerarDanfe };
