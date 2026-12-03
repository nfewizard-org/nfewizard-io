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
import type { ICMS, DetProd, Vol } from '@nfewizard/types/nfe';
import { format, parseISO } from 'date-fns';
import { getCstOrCsosn } from './utils/getCstOrCsosn';
import { getItemRtc } from './utils/getRtcValues';
import type { NFeGerarDanfe } from './NFEGerarDanfe';

/**
 * DANFE da NF-e modelo 55 na orientação paisagem (tpImp=2), leiaute alternativo da NT 2026.010:
 * mesmos campos do retrato, em outra disposição (canhoto na lateral direita, seções em largura total).
 */

interface Celula {
    l: string;
    v?: string;
    /** fração da largura da linha */
    f: number;
    a?: 'left' | 'right' | 'center';
}

const PAGE_W = 841.89;
const PAGE_H = 595.28;
const ESQ = 14;
const CANHOTO_W = 38;
const MW = PAGE_W - ESQ - 14 - CANHOTO_W - 3;
const FOOTER_H = 70;
const LINHA_H = 19;

export const MARGENS_PAISAGEM = { top: 14, right: 14, bottom: 10, left: ESQ };

export function renderPaisagem(d: NFeGerarDanfe): void {
    const doc = d.doc;
    const fmt = (v: unknown) => (v === undefined || v === null || v === '' ? '' : d.formatDecimal(v as any));
    const txt = (v: unknown) => (v === undefined || v === null ? '' : String(v));
    const linha = () => d.setLineStyle(0.75, '#1c1c1c');

    const cell = (x: number, y: number, w: number, h: number, c: Celula) => {
        doc.rect(x, y, w, h).stroke();
        doc.font('Times-Roman').fontSize(c.l.length * 2.6 > w ? 4.2 : 5).fillColor('black').text(c.l, x + 3, y + 3, {
            characterSpacing: 0.3,
            width: w - 5,
            lineBreak: false,
        });
        if (c.v !== undefined) {
            doc.fontSize(8).text(c.v, x + 3, y + 9, {
                characterSpacing: 0.6,
                width: w - 6,
                align: c.a || 'left',
                lineBreak: false,
                ellipsis: true,
            });
        }
    };

    /** Desenha uma linha de células; as frações são normalizadas para ocupar toda a largura. */
    const row = (y: number, cells: Celula[], h = LINHA_H) => {
        const soma = cells.reduce((acc, c) => acc + c.f, 0);
        let x = ESQ;
        cells.forEach((c) => {
            const w = (c.f / soma) * MW;
            cell(x, y, w, h, c);
            x += w;
        });
        return y + h;
    };

    const titulo = (y: number, texto: string) => {
        doc.font('Times-Bold').fontSize(6).fillColor('black').text(texto, ESQ, y, { characterSpacing: 0.5, lineBreak: false });
        return y + 8;
    };

    const data = (v?: string) => {
        if (!v) return '';
        try {
            return format(new Date(v), 'dd/MM/yyyy');
        } catch {
            return '';
        }
    };

    /** Bloco de identificação: emitente, DANFE e chave de acesso. Repetido em todas as páginas. */
    const identificacao = (y: number, completo: boolean) => {
        linha();
        const h = 62;
        const wEmit = MW * 0.36;
        const wDanfe = MW * 0.2;
        const wChave = MW - wEmit - wDanfe;
        const emit = d.emit;
        const docEmit = d.documento.mascaraCnpjCpf(String(emit.CNPJCPF || emit.CNPJ || emit.CPF || ''));

        doc.rect(ESQ, y, wEmit, h).stroke();
        doc.font('Times-Bold').fontSize(9).text(emit.xNome || '', ESQ + 4, y + 8, { width: wEmit - 8, align: 'center', lineBreak: false, ellipsis: true });
        const e = emit.enderEmit;
        doc.font('Times-Roman').fontSize(6.5).text(
            `${e.xLgr}, ${e.nro}${emit.xFant ? ` - ${emit.xFant}` : ''}\n${e.xBairro} - ${e.xMun}/${e.UF} - CEP ${e.CEP}\nFone: ${e.fone || ''}`,
            ESQ + 4, y + 24, { width: wEmit - 8, align: 'center' },
        );

        doc.rect(ESQ + wEmit, y, wDanfe, h).stroke();
        doc.font('Times-Bold').fontSize(12).text('DANFE', ESQ + wEmit, y + 5, { width: wDanfe, align: 'center', characterSpacing: 1.5 });
        doc.font('Times-Roman').fontSize(5.5).text('DOCUMENTO AUXILIAR DA NOTA FISCAL ELETRÔNICA', ESQ + wEmit + 6, y + 19, { width: wDanfe - 12, align: 'center' });
        doc.fontSize(7).text('0 - ENTRADA\n1 - SAÍDA', ESQ + wEmit + 10, y + 32, { lineGap: 1 });
        doc.rect(ESQ + wEmit + wDanfe - 30, y + 31, 18, 18).stroke();
        doc.font('Times-Bold').fontSize(13).text(txt(d.ide.tpNF), ESQ + wEmit + wDanfe - 30, y + 34, { width: 18, align: 'center' });
        doc.font('Times-Roman').fontSize(6.5);
        doc.text(`Nº ${String(d.ide.nNF).padStart(9, '0').replace(/(\d{3})(\d{3})(\d{3})/, '$1.$2.$3')}`, ESQ + wEmit, y + 42, { width: wDanfe, align: 'center', lineBreak: false });
        doc.text(`SÉRIE ${String(d.ide.serie).padStart(3, '0')}`, ESQ + wEmit, y + 49, { width: wDanfe, align: 'center', lineBreak: false });

        const xChave = ESQ + wEmit + wDanfe;
        doc.rect(xChave, y, wChave, h).stroke();
        if (d.barcodeBuffer) {
            doc.image(d.barcodeBuffer, xChave + 8, y + 3, { width: wChave - 16, height: 24 });
        }
        doc.font('Times-Roman').fontSize(5).text('CHAVE DE ACESSO', xChave + 3, y + 30, { characterSpacing: 0.5, lineBreak: false });
        doc.fontSize(7).text(d.chave.replace(/(\d{4})(?=\d)/g, '$1 '), xChave, y + 38, { width: wChave, align: 'center', characterSpacing: 0.8, lineBreak: false });
        if (Number(d.ide.tpAmb) !== 2 && !d.enviada && !d.data.forceTransmitida) {
            doc.font('Times-Bold').fontSize(11).fillColor('red').text('NF-E NÃO ENVIADA PARA SEFAZ', xChave, y + 12, { width: wChave, align: 'center', lineBreak: false });
            doc.fillColor('black');
        }
        if (Number(d.ide.tpAmb) === 2 || d.enviada) {
            doc.font('Times-Roman').fontSize(6).text('Consulta de autenticidade no portal nacional da NF-e www.nfe.fazenda.gov.br/portal ou no site da Sefaz Autorizadora', xChave + 4, y + 52, { width: wChave - 8, align: 'center' });
        }
        let yy = y + h;
        if (!completo) return yy;

        let protocolo = '';
        if (Number(d.ide.tpAmb) === 2 || d.enviada) {
            const dh = d.protNFe?.infProt.dhRecbto ? format(new Date(d.protNFe.infProt.dhRecbto), 'dd/MM/yyyy HH:mm:ss') : '';
            protocolo = `${txt(d.protNFe?.infProt.nProt)} ${dh}`.trim();
        }
        yy = row(yy, [
            { l: 'NATUREZA DA OPERAÇÃO', v: txt(d.ide.natOp), f: 0.58 },
            { l: 'PROTOCOLO DE AUTORIZAÇÃO DE USO', v: protocolo, f: 0.42 },
        ]);
        yy = row(yy, [
            { l: 'INSCRIÇÃO ESTADUAL', v: txt(emit.IE), f: 0.3 },
            { l: 'INSCRIÇÃO ESTADUAL DO SUBST. TRIBUTÁRIO', v: txt(emit.IEST), f: 0.3 },
            { l: 'CNPJ / CPF', v: docEmit, f: 0.4, a: 'right' },
        ]);
        if (d.crtOffset > 0) {
            const crtDesc: Record<string, string> = {
                '1': '1 - SIMPLES NACIONAL',
                '2': '2 - SIMPLES NACIONAL - EXCESSO DE SUBLIMITE DE RECEITA BRUTA',
                '3': '3 - REGIME NORMAL',
                '4': '4 - MEI',
            };
            const crt = String(emit.CRT);
            yy = row(yy, [
                { l: 'CÓDIGO DO REGIME TRIBUTÁRIO', v: crtDesc[crt] || crt, f: 0.5 },
                // Área reservada, sem conteúdo até NT futura publicar a tag/ID de origem da informação
                { l: 'TIPO DE REGIME DE APURAÇÃO DO IBS E DA CBS', f: 0.5 },
            ]);
        }
        return yy;
    };

    /** Canhoto na lateral direita (facultativo, pode ser suprimido pelo emitente). */
    const canhoto = () => {
        const x = ESQ + MW + 3;
        const yTop = 14;
        const h = PAGE_H - 14 - 10;
        linha();
        doc.rect(x, yTop, CANHOTO_W, h).stroke();
        doc.moveTo(x + 19, yTop).lineTo(x + 19, yTop + h - 56).stroke();
        doc.moveTo(x, yTop + h - 56).lineTo(x + CANHOTO_W, yTop + h - 56).stroke();
        const vertical = (texto: string, cx: number, yBase: number, largura: number, tamanho: number, align: 'left' | 'center' = 'left') => {
            doc.save();
            doc.rotate(-90, { origin: [cx, yBase] });
            doc.font('Times-Roman').fontSize(tamanho).fillColor('black').text(texto, cx, yBase, { width: largura, align, lineBreak: false });
            doc.restore();
        };
        // texto rotacionado: o início fica embaixo e a leitura sobe
        vertical(`RECEBEMOS DE ${txt(d.emit.xNome)} OS PRODUTOS / SERVIÇOS CONSTANTES DA NOTA FISCAL ELETRÔNICA INDICADA AO LADO`, x + 3, yTop + h - 60, h - 64, 5.5);
        vertical('DATA DE RECEBIMENTO', x + 22, yTop + h - 60, 90, 5);
        vertical('IDENTIFICAÇÃO E ASSINATURA DO RECEBEDOR', x + 22, yTop + h - 160, h - 230, 5);
        doc.font('Times-Bold').fontSize(8).text('NF-e', x, yTop + h - 50, { width: CANHOTO_W, align: 'center' });
        doc.font('Times-Roman').fontSize(6).text(`Nº ${String(d.ide.nNF).padStart(9, '0')}\nSÉRIE ${String(d.ide.serie).padStart(3, '0')}`, x, yTop + h - 38, { width: CANHOTO_W, align: 'center' });
    };

    const rodape = () => {
        const y = PAGE_H - 10 - FOOTER_H;
        linha();
        titulo(y - 8, 'DADOS ADICIONAIS');
        const w1 = MW * 0.62;
        doc.rect(ESQ, y, w1, FOOTER_H).stroke();
        doc.font('Times-Roman').fontSize(5).text('INFORMAÇÕES COMPLEMENTARES', ESQ + 3, y + 3, { characterSpacing: 0.5, lineBreak: false });
        doc.fontSize(7).text(txt(d.infAdic?.infCpl), ESQ + 4, y + 11, { width: w1 - 8, height: FOOTER_H - 14, lineBreak: true, ellipsis: true });
        doc.rect(ESQ + w1, y, MW - w1, FOOTER_H).stroke();
        doc.fontSize(5).text('RESERVADO AO FISCO', ESQ + w1 + 3, y + 3, { characterSpacing: 0.5, lineBreak: false });
        doc.fontSize(7).text(txt(d.infAdic?.infAdFisco), ESQ + w1 + 4, y + 11, { width: MW - w1 - 8, height: FOOTER_H - 14, ellipsis: true });

        if (d.exibirMarcaDaguaDanfe) {
            doc.font('Times-Bold').fontSize(24).fillColor('#c7c7c7').text('NFeWizard-io', ESQ + 120, y + 24, { characterSpacing: 0.5, lineBreak: false });
            doc.fillColor('black');
        }
        if (Number(d.ide.tpAmb) === 2) {
            doc.font('Times-Bold').fontSize(13).fillColor('grey').text('AMBIENTE DE HOMOLOGAÇÃO - NF-E SEM VALOR FISCAL', ESQ + 40, y + 46, { characterSpacing: 1, lineBreak: false });
            doc.fillColor('black');
        }
    };

    /** Título e cabeçalho da grade de itens (NT 2026.010, modelo horizontal). */
    const cols = [
        { w: 250.89, t: 'DESCRIÇÃO DO PRODUTO / SERVIÇO' },
        { w: 52, t: 'CST /\nCFOP' },
        { w: 62, t: 'QTD / UN' },
        { w: 62, t: 'VLR UNIT' },
        { w: 62, t: 'VLR TOTAL' },
        { w: 92, t: 'BASES DE CÁLCULO' },
        { w: 96, t: 'ALÍQUOTAS' },
        { w: 96, t: 'VALOR DOS TRIBUTOS' },
    ];
    const xs: number[] = [];
    cols.reduce((acc, c) => { xs.push(acc); return acc + c.w; }, ESQ);

    const cabecalhoItens = (y: number) => {
        y = titulo(y, 'DADOS DOS PRODUTOS / SERVIÇOS');
        cols.forEach((c, i) => {
            doc.rect(xs[i], y, c.w, 15).fillAndStroke('#DDDDDD', '#1c1c1c');
            linha();
            doc.font('Times-Roman').fontSize(5.7).text(c.t, xs[i], y + (c.t.includes('\n') ? 2.8 : 5.4), { width: c.w, align: 'center' });
        });
        return y + 15;
    };

    const celulasItem = (item: DetProd) => {
        const rtc = getItemRtc(item.imposto);
        const icms = item.imposto.ICMS as ICMS | undefined;
        const CST = icms ? getCstOrCsosn(icms) : '';
        const ipi = item.imposto.IPI?.IPITrib as any;
        let vBC = '0,00', vICMS = '0,00', pICMS = '0,00';
        if (icms) {
            const grupo = Object.values(icms)[0] as any;
            if (grupo) {
                vBC = fmt(grupo.vBC) || vBC;
                vICMS = fmt(grupo.vICMS) || vICMS;
                pICMS = fmt(grupo.pICMS) || pICMS;
            }
        }
        const par = (rotulo: string, valor: string) => ({ rotulo, valor });
        const bases = [par('ICMS', vBC)];
        const aliq = [par('ICMS', `${pICMS}%`)];
        const valores = [par('ICMS', vICMS)];
        if (rtc.temIBSCBS) {
            bases.push(par('IBS/CBS', fmt(rtc.vBC)));
            aliq.push(par('IBS UF', `${fmt(rtc.pIBSUF)}%`), par('IBS MUN', `${fmt(rtc.pIBSMun)}%`), par('CBS', `${fmt(rtc.pCBS)}%`));
            valores.push(par('IBS UF', fmt(rtc.vIBSUF)), par('IBS MUN', fmt(rtc.vIBSMun)), par('CBS', fmt(rtc.vCBS)));
        }
        if (rtc.temIS) {
            bases.push(par('IS', fmt(rtc.vBCIS)));
            aliq.push(par('IS', `${fmt(rtc.pIS)}%`));
            valores.push(par('IS', fmt(rtc.vIS)));
        }
        if (ipi) {
            bases.push(par('IPI', fmt(ipi.vBC)));
            aliq.push(par('IPI', `${fmt(ipi.pIPI)}%`));
            valores.push(par('IPI', fmt(ipi.vIPI)));
        }
        const compl = [item.prod.NCM ? `[NCM ${item.prod.NCM}]` : '', rtc.cClassTrib ? `[cClassTrib ${rtc.cClassTrib}]` : ''].filter(Boolean).join(' ');
        const desc = [item.prod.xProd || '', item.infAdProd || '', compl].filter(Boolean).join('\n');
        const quant = parseFloat(String(item.prod.qCom || item.prod.qTrib)).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 3 });
        return { desc, CST, bases, aliq, valores, quant };
    };

    const lineH = 6.6;
    const alturaItem = (c: ReturnType<typeof celulasItem>) => {
        doc.font('Times-Roman').fontSize(6);
        const descH = doc.heightOfString(c.desc, { width: cols[0].w - 6 });
        return Math.max(15, descH + 8, Math.max(c.bases.length, c.aliq.length, c.valores.length) * lineH + 6);
    };

    const desenhaItem = (y: number, item: DetProd, c: ReturnType<typeof celulasItem>, h: number) => {
        linha();
        cols.forEach((col, i) => doc.rect(xs[i], y, col.w, h).stroke());
        doc.font('Times-Roman').fontSize(6).fillColor('black');
        doc.text(c.desc, xs[0] + 3, y + 4, { width: cols[0].w - 6 });
        doc.text(`CST ${c.CST}\nCFOP ${txt(item.prod.CFOP)}`, xs[1] + 3, y + 4, { width: cols[1].w - 4 });
        doc.text(`${c.quant}\n${txt(item.prod.uCom || item.prod.uTrib)}`, xs[2], y + 4, { width: cols[2].w - 3, align: 'right' });
        const vUn = parseFloat(String(item.prod.vUnCom || item.prod.vUnTrib || '0'));
        doc.text(vUn.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }), xs[3], y + 4, { width: cols[3].w - 3, align: 'right' });
        doc.text(fmt(item.prod.vProd), xs[4], y + 4, { width: cols[4].w - 3, align: 'right' });
        const lista = (idx: number, linhas: { rotulo: string; valor: string }[]) => linhas.forEach((l, n) => {
            const yy = y + 4 + n * lineH;
            doc.text(l.rotulo, xs[idx] + 3, yy, { width: cols[idx].w / 2, lineBreak: false });
            doc.text(l.valor, xs[idx], yy, { width: cols[idx].w - 3, align: 'right', lineBreak: false });
        });
        lista(5, c.bases);
        lista(6, c.aliq);
        lista(7, c.valores);
    };

    /** Elementos de toda página: canhoto, rodapé e, a partir da segunda, a identificação compacta. */
    const fixos = (primeira: boolean) => {
        canhoto();
        rodape();
        return primeira ? 14 : identificacao(14, false) + 2;
    };
    const novaPagina = () => {
        doc.addPage();
        return fixos(false);
    };

    // ---------------------------------------------------------------- página 1
    const ICMSTot = d.total.ICMSTot;
    fixos(true);
    let y = 14;
    y = identificacao(y, true);

    // Destinatário / remetente
    y = titulo(y + 1, 'DESTINATÁRIO / REMETENTE');
    const dest = d.dest;
    const docDest = d.documento.mascaraCnpjCpf(String(dest?.CNPJCPF || dest?.CNPJ || dest?.CPF || ''));
    const nomeDest = Number(d.ide.tpAmb) === 2 ? 'NF-E EMITIDA EM AMBIENTE DE HOMOLOGACAO - SEM VALOR FISCAL' : txt(dest?.xNome);
    const dhSai = (d.ide as any).dhSaiEnt as string | undefined;
    y = row(y, [
        { l: 'NOME / RAZÃO SOCIAL', v: nomeDest, f: 0.5 },
        { l: 'CNPJ / CPF', v: docDest, f: 0.2 },
        { l: 'DATA DA EMISSÃO', v: data(d.ide.dhEmi), f: 0.15 },
        { l: 'DATA DE ENTRADA / SAÍDA', v: data(dhSai), f: 0.15 },
    ]);
    const ed = dest?.enderDest;
    y = row(y, [
        { l: 'ENDEREÇO', v: ed ? `${txt(ed.xLgr)}, ${txt(ed.nro)}` : '', f: 0.4 },
        { l: 'BAIRRO / DISTRITO', v: txt(ed?.xBairro), f: 0.25 },
        { l: 'MUNICÍPIO', v: txt(ed?.xMun), f: 0.2 },
        { l: 'UF', v: txt(ed?.UF), f: 0.05 },
        { l: 'CEP', v: txt(ed?.CEP), f: 0.1 },
    ]);
    y = row(y, [
        { l: 'FONE / FAX', v: txt(ed?.fone), f: 0.25 },
        { l: 'INSCRIÇÃO ESTADUAL', v: txt(dest?.IE), f: 0.25 },
        { l: 'HORA DA SAÍDA', v: dhSai ? (() => { try { return format(new Date(dhSai), 'HH:mm'); } catch { return ''; } })() : '', f: 0.15 },
    ]);

    // Fatura / duplicatas (facultativo)
    const dups = d.cobr?.dup ? (Array.isArray(d.cobr.dup) ? d.cobr.dup : [d.cobr.dup]).filter(Boolean) : [];
    if (dups.length > 0) {
        y = titulo(y + 1, 'FATURA / DUPLICATAS');
        const porLinha = 6;
        for (let i = 0; i < dups.length; i += porLinha) {
            const grupo = dups.slice(i, i + porLinha);
            const w = MW / porLinha;
            grupo.forEach((dup: any, j: number) => {
                let venc = '';
                try { venc = dup.dVenc ? format(parseISO(String(dup.dVenc)), 'dd/MM/yyyy') : ''; } catch { venc = ''; }
                cell(ESQ + j * w, y, w, LINHA_H, { l: `DUP. ${txt(dup.nDup)}  VENC. ${venc}`, v: fmt(dup.vDup), a: 'right', f: 1 });
            });
            y += LINHA_H;
        }
    }

    // Totais
    y = titulo(y + 1, 'TOTAL DOS PRODUTOS E TOTAL DA NOTA');
    y = row(y, [
        { l: 'VALOR TOTAL DOS PRODUTOS', v: fmt(ICMSTot.vProd) || '0,00', f: 1, a: 'right' },
        { l: 'VALOR DO FRETE', v: fmt(ICMSTot.vFrete) || '0,00', f: 1, a: 'right' },
        { l: 'VALOR DO SEGURO', v: fmt(ICMSTot.vSeg) || '0,00', f: 1, a: 'right' },
        { l: 'DESCONTO', v: fmt(ICMSTot.vDesc) || '0,00', f: 1, a: 'right' },
        { l: 'OUTRAS DESPESAS ACESSÓRIAS', v: fmt(ICMSTot.vOutro) || '0,00', f: 1, a: 'right' },
        { l: 'VALOR TOTAL DA NOTA', v: fmt(ICMSTot.vNF) || '0,00', f: 1, a: 'right' },
    ]);

    y = titulo(y + 1, 'TOTAL DO ICMS / IPI');
    y = row(y, [
        { l: 'BASE DE CÁLCULO DO ICMS', v: fmt(ICMSTot.vBC) || '0,00', f: 1, a: 'right' },
        { l: 'VALOR DO ICMS', v: fmt(ICMSTot.vICMS) || '0,00', f: 1, a: 'right' },
        { l: 'BASE DE CÁLCULO DO ICMS ST', v: fmt(ICMSTot.vBCST) || '0,00', f: 1, a: 'right' },
        { l: 'VALOR DO ICMS ST', v: fmt(ICMSTot.vST) || '0,00', f: 1, a: 'right' },
        { l: 'VALOR APROX. DOS TRIBUTOS', v: fmt(ICMSTot.vTotTrib) || '0,00', f: 1, a: 'right' },
        { l: 'VALOR DO IPI', v: fmt(ICMSTot.vIPI) || '0,00', f: 1, a: 'right' },
    ]);
    // linhas facultativas: FCP, DIFAL e ICMS monofásico (NT 2026.010 §4.4)
    d.linhasIcmsOpcionais.forEach((l) => {
        y = row(y, l.map((c) => ({ l: c.rotulo, v: fmt(c.valor), f: 1, a: 'right' as const })));
    });

    // Total do IBS / CBS / IS (NT 2026.010 §4.1)
    if (d.totaisRtc) {
        y = titulo(y + 1, 'TOTAL DO IBS / CBS / IS');
        y = row(y, d.totaisRtc.principais.map((c) => ({ l: c.rotulo, v: fmt(c.valor), f: 1, a: 'right' as const })));
        if (d.totaisRtc.monofasicos.length > 0) {
            y = row(y, d.totaisRtc.monofasicos.map((c) => ({ l: c.rotulo, v: fmt(c.valor), f: 1, a: 'right' as const })));
        }
    }

    // Cálculo do ISSQN (facultativo)
    if (d.issqn) {
        y = titulo(y + 1, 'CÁLCULO DO ISSQN');
        y = row(y, d.issqn.map((c, i) => ({ l: c.rotulo, v: i === 0 ? txt(c.valor) : fmt(c.valor), f: 1, a: i === 0 ? 'left' as const : 'right' as const })));
    }

    // Transportador / volumes (facultativo: só com dados de transporte)
    const transp = d.transp;
    const modFrete: Record<string, string> = { '0': '0 - REMETENTE (CIF)', '1': '1 - DESTINATÁRIO (FOB)', '2': '2 - TERCEIROS', '3': '3 - PRÓPRIO REMETENTE', '4': '4 - PRÓPRIO DESTINATÁRIO', '9': '9 - SEM FRETE' };
    const t = transp.transporta;
    const veic: any = (transp as any).veicTransp;
    const vols: Vol[] = transp.vol ? (Array.isArray(transp.vol) ? transp.vol : [transp.vol]) : [];
    y = titulo(y + 1, 'TRANSPORTADOR / VOLUMES TRANSPORTADOS');
    y = row(y, [
        { l: 'RAZÃO SOCIAL', v: txt(t?.xNome), f: 0.3 },
        { l: 'FRETE POR CONTA', v: modFrete[String(parseInt(String(transp.modFrete)))] || '', f: 0.17 },
        { l: 'PLACA DO VEÍCULO', v: txt(veic?.placa), f: 0.12 },
        { l: 'UF', v: txt(veic?.UF), f: 0.05 },
        { l: 'CNPJ / CPF', v: d.documento.mascaraCnpjCpf(String(t?.CNPJCPF || t?.CNPJ || t?.CPF || '')), f: 0.2 },
        { l: 'INSCRIÇÃO ESTADUAL', v: txt(t?.IE), f: 0.16 },
    ]);
    y = row(y, [
        { l: 'ENDEREÇO', v: txt(t?.xEnder), f: 0.4 },
        { l: 'MUNICÍPIO', v: txt(t?.xMun), f: 0.35 },
        { l: 'UF', v: txt(t?.UF), f: 0.05 },
    ]);
    (vols.length > 0 ? vols : [undefined]).slice(0, 2).forEach((vol: any) => {
        y = row(y, [
            { l: 'QUANTIDADE', v: txt(vol?.qVol), f: 0.12 },
            { l: 'ESPÉCIE', v: txt(vol?.esp), f: 0.2 },
            { l: 'MARCA', v: txt(vol?.marca), f: 0.2 },
            { l: 'NUMERAÇÃO', v: txt(vol?.nVol), f: 0.16 },
            { l: 'PESO BRUTO', v: vol?.pesoB !== undefined ? `${fmt(vol.pesoB)} kg` : '', f: 0.16, a: 'right' },
            { l: 'PESO LÍQUIDO', v: vol?.pesoL !== undefined ? `${fmt(vol.pesoL)} kg` : '', f: 0.16, a: 'right' },
        ]);
    });

    // ---------------------------------------------------------------- itens
    const limite = PAGE_H - 10 - FOOTER_H - 12;
    const itens = Array.isArray(d.det) ? d.det : [d.det];
    const primeira = celulasItem(itens[0]);
    if (y + 9 + 15 + alturaItem(primeira) > limite) {
        y = novaPagina();
    }
    y = cabecalhoItens(y + 1);
    for (const item of itens) {
        const c = celulasItem(item);
        const h = alturaItem(c);
        if (y + h > limite) {
            y = cabecalhoItens(novaPagina());
        }
        desenhaItem(y, item, c, h);
        y += h;
    }

    // "FOLHA n/N": o total de páginas só é conhecido ao final
    const { start, count } = doc.bufferedPageRange();
    for (let i = start; i < start + count; i++) {
        doc.switchToPage(i);
        doc.font('Times-Roman').fontSize(6.5).fillColor('black').text(
            `FOLHA ${i - start + 1}/${count}`,
            ESQ + MW * 0.36, 14 + 56, { width: MW * 0.2, align: 'center', lineBreak: false },
        );
    }
}
