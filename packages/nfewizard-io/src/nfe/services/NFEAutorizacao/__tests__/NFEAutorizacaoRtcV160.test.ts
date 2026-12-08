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
import { NFE_SchemaValidate, XmlBuilder } from '@nfewizard/shared';
import NFEAutorizacaoService from '../NFEAutorizacaoService';

/**
 * NT 2025.002-RTC v1.60 - Reforma Tributária (NF-e modelo 55).
 *
 * Os XMLs são gerados pelo NFE_GerarXml (XmlBuilder real) e validados contra o
 * leiaute local (PL_010i). Só a assinatura é trocada por um bloco fictício, que
 * precisa apenas respeitar o schema, para o teste não depender de certificado.
 */

const ASSINATURA_FICTICIA = '<Signature xmlns="http://www.w3.org/2000/09/xmldsig#"><SignedInfo>'
    + '<CanonicalizationMethod Algorithm="http://www.w3.org/TR/2001/REC-xml-c14n-20010315"/>'
    + '<SignatureMethod Algorithm="http://www.w3.org/2000/09/xmldsig#rsa-sha1"/>'
    + '<Reference URI="#NFe"><Transforms>'
    + '<Transform Algorithm="http://www.w3.org/2000/09/xmldsig#enveloped-signature"/>'
    + '<Transform Algorithm="http://www.w3.org/TR/2001/REC-xml-c14n-20010315"/>'
    + '</Transforms><DigestMethod Algorithm="http://www.w3.org/2000/09/xmldsig#sha1"/>'
    + '<DigestValue>AAAA</DigestValue></Reference></SignedInfo><SignatureValue>AAAA</SignatureValue>'
    + '<KeyInfo><X509Data><X509Certificate>AAAA</X509Certificate></X509Data></KeyInfo></Signature>';

const criarServico = () => {
    const environment: any = { getConfig: () => ({ nfe: { ambiente: 2 }, dfe: { UF: 'PR' } }) };
    const xmlBuilder = new XmlBuilder(environment);
    xmlBuilder.assinarXML = (xml: string) => xml.replace(/<\/NFe>$/, `${ASSINATURA_FICTICIA}</NFe>`);
    return new NFEAutorizacaoService(environment, {} as any, xmlBuilder, {} as any, {} as any, {} as any);
};

const ICMS_SN_102 = { ICMSSN102: { orig: 0, CSOSN: '102' } };

const ENDERECO = {
    xLgr: 'Rua Exemplo', nro: '123', xBairro: 'Centro', cMun: 4115200, xMun: 'Maringa',
    UF: 'PR', CEP: '87000000', cPais: 1058, xPais: 'BRASIL',
};

type Cenario = {
    emit?: Record<string, any>;
    ide?: Record<string, any>;
    dest?: Record<string, any>;
    det?: Record<string, any>;
    prod?: Record<string, any>;
    ICMS?: Record<string, any>;
    IBSCBS?: Record<string, any>;
    IBSCBSTot?: Record<string, any>;
};

const montarLote = ({ emit = { CRT: 3 }, ide = {}, dest = {}, det = {}, prod = {}, ICMS = ICMS_SN_102, IBSCBS, IBSCBSTot }: Cenario): any => ({
    idLote: 1,
    indSinc: 1,
    NFe: [{
        infNFe: {
            ide: {
                cUF: 41, cNF: '83341827', natOp: 'Venda', mod: 55, serie: '1', nNF: '3403',
                dhEmi: '2026-11-17T10:00:00-03:00', tpNF: 1, idDest: 1, cMunFG: 4115200, tpImp: 1,
                tpEmis: 1, cDV: 0, tpAmb: 2, finNFe: 1, indFinal: 1, indPres: 1, indIntermed: 0,
                procEmi: 0, verProc: 'nfewizard-teste', ...ide,
            },
            emit: { CNPJCPF: '12345678000195', xNome: 'EMITENTE TESTE LTDA', enderEmit: ENDERECO, IE: '9012345678', ...emit },
            dest: { CNPJCPF: '02916265038485', xNome: 'DESTINATARIO TESTE', enderDest: ENDERECO, indIEDest: 9, ...dest },
            det: [{
                prod: {
                    cProd: '1', cEAN: 'SEM GTIN', xProd: 'PRODUTO TESTE', NCM: '61091000', CFOP: 5102,
                    uCom: 'UN', qCom: '1.0000', vUnCom: '100.00', vProd: '100.00', cEANTrib: 'SEM GTIN',
                    uTrib: 'UN', qTrib: '1.0000', vUnTrib: '100.00', indTot: 1, ...prod,
                },
                imposto: {
                    ICMS,
                    PIS: { PISNT: { CST: '07' } },
                    COFINS: { COFINSNT: { CST: '07' } },
                    ...(IBSCBS ? { IBSCBS } : {}),
                },
                ...det,
            }],
            total: {
                ICMSTot: {
                    vBC: '0.00', vICMS: '0.00', vICMSDeson: '0.00', vFCP: '0.00', vBCST: '0.00', vST: '0.00',
                    vFCPST: '0.00', vFCPSTRet: '0.00', vProd: '100.00', vFrete: '0.00', vSeg: '0.00',
                    vDesc: '0.00', vII: '0.00', vIPI: '0.00', vIPIDevol: '0.00', vPIS: '0.00',
                    vCOFINS: '0.00', vOutro: '0.00', vNF: '100.00',
                },
                ...(IBSCBSTot ? { IBSCBSTot } : {}),
            },
            transp: { modFrete: 9 },
            pag: { detPag: { indPag: 0, tPag: '01', vPag: '100.00' } },
        },
    }],
});

const G_IBSCBS = {
    vBC: '100.00',
    gIBSUF: { pIBSUF: '0.10', vIBSUF: '0.10' },
    gIBSMun: { pIBSMun: '0.00', vIBSMun: '0.00' },
    vIBS: '0.10',
    gCBS: { pCBS: '0.90', vCBS: '0.90' },
};

const TOTAIS_IBS_CBS = {
    gIBS: {
        gIBSUF: { vDif: '0.00', vDevTrib: '0.00', vIBSUF: '0.10' },
        gIBSMun: { vDif: '0.00', vDevTrib: '0.00', vIBSMun: '0.00' },
        vIBS: '0.10', vCredPres: '0.00', vCredPresCondSus: '0.00',
    },
    gCBS: { vDif: '0.00', vDevTrib: '0.00', vCBS: '0.90', vCredPres: '0.00', vCredPresCondSus: '0.00' },
};

const CHAVE = '41261112345678000195550010000034031833418270';

const gerarXml = async (cenario: Cenario) => {
    const { xmlEnviNFe } = await criarServico().ExecGerarXml(montarLote(cenario));
    return xmlEnviNFe;
};

const validar = (xml: string) => NFE_SchemaValidate(xml, 'NFEAutorizacao', { validator: 'validateSchemaJsBased' });

describe('NFEAutorizacaoService - NT 2025.002 v1.60 (modelo 55)', () => {
    it('identificação adicional, contranota, CIB-Obras, nDPI e redução de BC, mesmo informados fora de ordem', async () => {
        const xml = await gerarXml({
            // campos novos propositalmente no começo/fim errado dos objetos
            emit: { gContranotaPR: { cIndOpCN: 1 }, gIdentificacaoAdicional: { CPFAdicional: '12345678909' }, CRT: 3 },
            dest: { gIdentificacaoAdicional: { CNPJAdicional: '12345678000195' }, cCIBObra: '123456789012' },
            prod: { nDPI: '202600000000012', indBemMovelUsado: 2 },
            IBSCBS: { CST: '000', cClassTrib: '000001', gIBSCBS: { gRedBC: { vRedBCCBS: '1.00', vRedBCIBS: '2.00' }, ...G_IBSCBS } },
        });

        await expect(validar(xml)).resolves.toMatchObject({ success: true });
        expect(xml).toContain('<nDPI>202600000000012</nDPI><CFOP>');
        expect(xml).toContain('<gRedBC><vRedBCIBS>2.00</vRedBCIBS><vRedBCCBS>1.00</vRedBCCBS></gRedBC>');
    });

    it('tpNFDebito 09, DFeReferenciado múltiplo com indRefPerda e gPagAntecipado no item (VD)', async () => {
        const xml = await gerarXml({
            ide: { tpNFDebito: '09' },
            det: {
                gPagAntecipado: { gRefNFe: [{ refNFe: CHAVE }, { refNFe: CHAVE.replace(/0$/, '1') }] },
                DFeReferenciado: [
                    { indRefPerda: 3, nItem: 1, chaveAcesso: CHAVE },
                    { chaveAcesso: CHAVE, nItem: 2 },
                ],
            },
        });

        await expect(validar(xml)).resolves.toMatchObject({ success: true });
        expect(xml).toContain('<chaveAcesso>' + CHAVE + '</chaveAcesso><nItem>1</nItem><indRefPerda>3</indRefPerda>');
        expect(xml.indexOf('</DFeReferenciado><gPagAntecipado>')).toBeGreaterThan(0);
    });

    it('competApur na transferência de crédito, dPerda no estorno e xDecPag no crédito presumido', async () => {
        const xml = await gerarXml({
            ide: { tpNFDebito: '07' },
            IBSCBS: {
                CST: '000',
                cClassTrib: '000001',
                // gIBSCBS, gIBSCBSMono e gTransfCred são alternativos no schema
                gTransfCred: { vCBS: '1.00', vIBS: '2.00', competApur: '2026-11' },
                gEstornoCred: { dPerda: '2026-11-10', vCBSEstCred: '1.00', vIBSEstCred: '2.00' },
            },
        });

        await expect(validar(xml)).resolves.toMatchObject({ success: true });
        expect(xml).toContain('<gTransfCred><competApur>2026-11</competApur><vIBS>2.00</vIBS><vCBS>1.00</vCBS></gTransfCred>');
        expect(xml).toContain('<vCBSEstCred>1.00</vCBSEstCred><dPerda>2026-11-10</dPerda>');
    });

    it('indTransicao408 logo depois do pCBS e identProd por último no prod', async () => {
        const xml = await gerarXml({
            prod: { identProd: { cIdentProd: 'ABC12', tpIdentProd: '01' }, indBemMovelUsado: 3 },
            IBSCBS: { CST: '000', cClassTrib: '000001', gIBSCBS: { ...G_IBSCBS, gCBS: { pCBS: '0.00', vCBS: '0.00', indTransicao408: 1 } } },
        });

        await expect(validar(xml)).resolves.toMatchObject({ success: true });
        expect(xml).toContain('<pCBS>0.00</pCBS><indTransicao408>1</indTransicao408>');
        expect(xml).toContain('<identProd><tpIdentProd>01</tpIdentProd><cIdentProd>ABC12</cIdentProd></identProd></prod>');
    });

    it('ainda aceita o gPagAntecipado antigo no ide (a vedação é só a RV BC01-10, em 2027)', async () => {
        const xml = await gerarXml({ ide: { gPagAntecipado: { refNFe: CHAVE } } });

        await expect(validar(xml)).resolves.toMatchObject({ success: true });
        expect(xml).toContain('<gPagAntecipado><refNFe>' + CHAVE + '</refNFe></gPagAntecipado></ide>');
    });
});
