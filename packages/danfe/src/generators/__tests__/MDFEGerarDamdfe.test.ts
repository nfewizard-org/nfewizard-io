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


import { execFileSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { MDFeGerarDamdfe, MDFE_GerarDamdfe } from '../MDFEGerarDamdfe';

const CHAVE = '41241011222333000181580010000000011123456786';
const CHAVE_NFE = '41241011222333000181550010000000011123456780';
const CHAVE_CTE = '41241011222333000181570010000000011123456782';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'damdfe-'));
afterAll(() => fs.rmSync(tmp, { recursive: true, force: true }));

function pdfTexto(arquivo: string): string {
    try {
        return execFileSync('pdftotext', ['-layout', arquivo, '-'], { encoding: 'utf8' });
    } catch {
        return '';
    }
}
const temPdftotext = (() => {
    try {
        execFileSync('pdftotext', ['-v'], { stdio: 'ignore' });
        return true;
    } catch {
        return false;
    }
})();
const itTexto = temPdftotext ? it : it.skip;

function mdfe(overrides: any = {}): any {
    return {
        infMDFe: {
            Id: `MDFe${CHAVE}`,
            versao: '3.00',
            ide: {
                cUF: 41, tpAmb: 1, tpEmit: 1, tpTransp: 1, mod: 58, serie: 1, nMDF: 1, cMDF: '12345678', cDV: 6,
                modal: 1, dhEmi: '2024-10-15T10:00:00-03:00', tpEmis: 1, procEmi: 0, verProc: '1.0', UFIni: 'PR', UFFim: 'SP',
                infMunCarrega: [{ cMunCarrega: '4106902', xMunCarrega: 'CURITIBA' }],
                ...overrides.ide,
            },
            emit: {
                CNPJ: '11222333000181', IE: '1234567890', xNome: 'TRANSPORTADORA TESTE LTDA',
                enderEmit: { xLgr: 'RUA TESTE', nro: '100', xBairro: 'CENTRO', cMun: '4106902', xMun: 'CURITIBA', CEP: '80000000', UF: 'PR', fone: '4133334444' },
            },
            infModal: overrides.infModal ?? {
                versaoModal: '3.00',
                rodo: {
                    infANTT: { RNTRC: '12345678', infContratante: [{ CNPJ: '99888777000166', xNome: 'CONTRATANTE SA' }] },
                    veicTracao: {
                        placa: 'ABC1D23', RENAVAM: '123456789', tara: '8000', capKG: '20000', tpRod: '03', tpCar: '02', UF: 'PR',
                        condutor: [{ xNome: 'JOAO DA SILVA', CPF: '12345678909' }],
                    },
                    veicReboque: [{ placa: 'XYZ9H87', tara: '5000', capKG: '25000', tpCar: '02', UF: 'PR' }],
                    lacRodo: [{ nLacre: 'L-001' }],
                },
            },
            infDoc: {
                infMunDescarga: [
                    { cMunDescarga: '3550308', xMunDescarga: 'SAO PAULO', infNFe: [{ chNFe: CHAVE_NFE }], infCTe: [{ chCTe: CHAVE_CTE }] },
                ],
            },
            seg: [{ infResp: { respSeg: 1, CNPJ: '11222333000181' }, infSeg: { xSeg: 'SEGURADORA TESTE', CNPJ: '55666777000188' }, nApol: 'AP123', nAver: ['AV1', 'AV2'] }],
            tot: { qCTe: 1, qNFe: 1, vCarga: '1500.00', cUnid: '01', qCarga: '500.0000' },
            lacres: [{ nLacre: 'LAC-9' }],
            infAdic: { infCpl: 'OBSERVACAO COMPLEMENTAR DO MANIFESTO' },
            ...overrides.infMDFe,
        },
        infMDFeSupl: { qrCodMDFe: `https://dfe-portal.svrs.rs.gov.br/mdfe/qrCode?chMDFe=${CHAVE}&tpAmb=1` },
    };
}

const prot = (): any => ({
    versao: '3.00',
    infProt: { tpAmb: 1, verAplic: 'RS', chMDFe: CHAVE, dhRecbto: '2024-10-15T10:00:05-03:00', nProt: '941240000000001', digVal: 'x', cStat: 100, xMotivo: 'Autorizado o uso do MDF-e' },
});

describe('MDFeGerarDamdfe - geração do PDF', () => {
    it('gera o PDF rodoviário autorizado (JSON) e devolve sucesso', async () => {
        const out = path.join(tmp, 'rodo.pdf');
        const r = await new MDFeGerarDamdfe({ data: { MDFe: mdfe(), protMDFe: prot() }, chave: CHAVE, outputPath: out }).generatePDF();

        expect(r.success).toBe(true);
        expect(fs.readFileSync(out).subarray(0, 5).toString()).toBe('%PDF-');
        expect(fs.statSync(out).size).toBeGreaterThan(5000);
    });

    itTexto('imprime emitente, identificação, protocolo, modal rodoviário, documentos e rodapé', async () => {
        const out = path.join(tmp, 'rodo-texto.pdf');
        await new MDFeGerarDamdfe({ data: { MDFe: mdfe(), protMDFe: prot() }, chave: CHAVE, outputPath: out }).generatePDF();
        const t = pdfTexto(out);

        expect(t).toContain('DAMDFE');
        expect(t).toContain('TRANSPORTADORA TESTE LTDA');
        expect(t).toContain('11.222.333/0001-81');
        expect(t).toContain('4124 1011 2223 3300 0181 5800 1000 0000 0111 2345 6786');
        expect(t).toContain('941240000000001 - 15/10/2024 10:00:05');
        expect(t).toContain('ABC1D23');
        expect(t).toContain('123.456.789-09');
        expect(t).toContain('JOAO DA SILVA');
        expect(t).toContain('XYZ9H87');
        expect(t).toContain('CAVALO MECÂNICO');
        expect(t).toContain('SEGURADORA TESTE');
        expect(t).toContain('LAC-9');
        expect(t).toContain('OBSERVACAO COMPLEMENTAR');
        expect(t).toContain('MUNICÍPIO DE DESCARGA: SAO PAULO');
        expect(t).toContain('NF-e');
        expect(t).toContain('CT-e');
        expect(t).toContain('500,000 KG'.replace(' KG', '')); // peso total formatado em pt-BR
        expect(t).not.toContain('SEM VALOR FISCAL');
        expect(t).not.toContain('SEM PROTOCOLO');
        expect(t).toContain('Página 1 de 1');
    });

    itTexto('em homologação imprime o aviso oficial centralizado em caixa alta', async () => {
        const out = path.join(tmp, 'homolog.pdf');
        const m = mdfe({ ide: { tpAmb: 2 } });
        await new MDFeGerarDamdfe({ data: { MDFe: m, protMDFe: prot() }, chave: CHAVE, outputPath: out }).generatePDF();
        expect(pdfTexto(out)).toContain('EMITIDO EM AMBIENTE DE HOMOLOGAÇÃO - SEM VALOR FISCAL');
    });

    itTexto('sem protocolo informa que o MDF-e não está autorizado', async () => {
        const out = path.join(tmp, 'semprot.pdf');
        await new MDFeGerarDamdfe({ data: { MDFe: mdfe() }, chave: CHAVE, outputPath: out }).generatePDF();
        const t = pdfTexto(out);
        expect(t).toContain('SEM PROTOCOLO DE AUTORIZAÇÃO');
    });

    itTexto('contingência (tpEmis=2) exibe a mensagem de emissão em contingência', async () => {
        const out = path.join(tmp, 'conting.pdf');
        await new MDFeGerarDamdfe({ data: { MDFe: mdfe({ ide: { tpEmis: 2 } }) }, chave: CHAVE, outputPath: out }).generatePDF();
        const t = pdfTexto(out);
        expect(t).toContain('EMISSÃO EM CONTINGÊNCIA');
        expect(t).toContain('168 horas');
    });

    itTexto('modal aéreo, aquaviário e ferroviário imprimem seus blocos', async () => {
        const casos: Array<[number, any, string[]]> = [
            [2, { aereo: { nac: '0001', matr: 'PTABC', nVoo: 'AB1234', cAerEmb: 'SBCT', cAerDes: 'SBGR', dVoo: '2024-10-15' } }, ['MODAL AÉREO', 'PTABC', 'AB1234', 'SBGR', '15/10/2024']],
            [3, { aquav: { irin: 'ABC123', tpEmb: '01', cEmbar: 'EMB001', xEmbar: 'NAVIO TESTE', nViag: '100', cPrtEmb: 'BRPNG', cPrtDest: 'BRSSZ', tpNav: 0, infTermCarreg: [{ cTermCarreg: 'TERM0001', xTermCarreg: 'TERMINAL PARANAGUA' }] } }, ['MODAL AQUAVIÁRIO', 'NAVIO TESTE', 'BRPNG', 'TERMINAL PARANAGUA']],
            [4, { ferrov: { trem: { xPref: 'T001', xOri: 'CWB', xDest: 'PNG', qVag: '1' }, vag: [{ nVag: '12345678', serie: 'ABC', pesoBC: '50', pesoR: '48', TU: '60' }] } }, ['MODAL FERROVIÁRIO', 'T001', '12345678', '50,000']],
        ];
        for (const [modal, infModal, esperado] of casos) {
            const out = path.join(tmp, `modal-${modal}.pdf`);
            await new MDFeGerarDamdfe({ data: { MDFe: mdfe({ ide: { modal }, infModal }), protMDFe: prot() }, chave: CHAVE, outputPath: out }).generatePDF();
            const t = pdfTexto(out);
            esperado.forEach((trecho) => expect(t).toContain(trecho));
        }
    });

    it('pagina a lista de documentos quando há muitos vinculados', async () => {
        const out = path.join(tmp, 'muitos.pdf');
        const nfes = Array.from({ length: 400 }, () => ({ chNFe: CHAVE_NFE }));
        const m = mdfe({ infMDFe: { infDoc: { infMunDescarga: [{ cMunDescarga: '3550308', xMunDescarga: 'SAO PAULO', infNFe: nfes }] } } });
        await new MDFeGerarDamdfe({ data: { MDFe: m, protMDFe: prot() }, chave: CHAVE, outputPath: out }).generatePDF();

        const paginas = (fs.readFileSync(out).toString('latin1').match(/\/Type \/Page\b/g) ?? []).length;
        expect(paginas).toBeGreaterThan(2);
        if (temPdftotext) {
            expect(pdfTexto(out)).toMatch(new RegExp(`Página ${paginas} de ${paginas}`));
        }
    });

    it('rejeita dados sem infMDFe', () => {
        expect(() => new MDFeGerarDamdfe({ data: { MDFe: {} as any }, chave: CHAVE, outputPath: path.join(tmp, 'x.pdf') })).toThrow('infMDFe');
    });
});

describe('MDFeGerarDamdfe - utilidades', () => {
    const gerador = () => new MDFeGerarDamdfe({ data: { MDFe: mdfe(), protMDFe: prot() }, chave: `MDFe${CHAVE.replace(/(.{4})/g, '$1 ')}`, outputPath: '' });

    it('normaliza a chave informada (prefixo MDFe e espaços)', () => {
        expect(gerador().chave).toBe(CHAVE);
    });

    it('formata CNPJ numérico, alfanumérico e CPF', () => {
        const g = gerador();
        expect(g.formatDocumento('11222333000181')).toBe('11.222.333/0001-81');
        expect(g.formatDocumento('12ABC34501DE35')).toBe('12.ABC.345/01DE-35');
        expect(g.formatDocumento('12345678909')).toBe('123.456.789-09');
    });

    it('usa o QR Code do XML e, na falta dele, monta a URL da consulta pública', () => {
        expect(gerador().getQrCodeUrl()).toBe(`https://dfe-portal.svrs.rs.gov.br/mdfe/qrCode?chMDFe=${CHAVE}&tpAmb=1`);
        const m = mdfe();
        delete m.infMDFeSupl;
        const g = new MDFeGerarDamdfe({ data: { MDFe: m }, chave: CHAVE, outputPath: '' });
        expect(g.getQrCodeUrl()).toBe(`https://dfe-portal.svrs.rs.gov.br/mdfe/qrCode?chMDFe=${CHAVE}&tpAmb=1`);
    });

    it('agrupa documentos por município e aceita objeto único (saída do parser de XML)', () => {
        const m = mdfe({ infMDFe: { infDoc: { infMunDescarga: { cMunDescarga: '1', xMunDescarga: 'X', infNFe: { chNFe: CHAVE_NFE } } } } });
        const g = new MDFeGerarDamdfe({ data: { MDFe: m }, chave: CHAVE, outputPath: '' });
        expect(g.getDocumentos()).toEqual([{ municipio: 'X', documentos: [{ tipo: 'NF-e', chave: CHAVE_NFE }] }]);
    });

    it('considera autorizado só com protocolo cStat 100 (ou forceTransmitida)', () => {
        expect(gerador().enviada).toBe(true);
        const rejeitado = prot();
        rejeitado.infProt.cStat = 539;
        expect(new MDFeGerarDamdfe({ data: { MDFe: mdfe(), protMDFe: rejeitado }, chave: CHAVE, outputPath: '' }).enviada).toBe(false);
        expect(new MDFeGerarDamdfe({ data: { MDFe: mdfe(), forceTransmitida: true }, chave: CHAVE, outputPath: '' }).enviada).toBe(true);
    });
});

describe('MDFE_GerarDamdfe - a partir do XML autorizado', () => {
    const xml = (nProt = '941240000000001') =>
        `<?xml version="1.0" encoding="UTF-8"?><mdfeProc xmlns="http://www.portalfiscal.inf.br/mdfe" versao="3.00"><MDFe xmlns="http://www.portalfiscal.inf.br/mdfe">` +
        `<infMDFe versao="3.00" Id="MDFe${CHAVE}"><ide><cUF>41</cUF><tpAmb>1</tpAmb><tpEmit>1</tpEmit><tpTransp>1</tpTransp><mod>58</mod><serie>1</serie><nMDF>1</nMDF><cMDF>12345678</cMDF><cDV>6</cDV><modal>1</modal><dhEmi>2024-10-15T10:00:00-03:00</dhEmi><tpEmis>1</tpEmis><procEmi>0</procEmi><verProc>1.0</verProc><UFIni>PR</UFIni><UFFim>SP</UFFim><infMunCarrega><cMunCarrega>4106902</cMunCarrega><xMunCarrega>CURITIBA</xMunCarrega></infMunCarrega></ide>` +
        `<emit><CNPJ>11222333000181</CNPJ><IE>1234567890</IE><xNome>EMITENTE XML LTDA</xNome><enderEmit><xLgr>RUA</xLgr><nro>1</nro><xBairro>B</xBairro><cMun>4106902</cMun><xMun>CURITIBA</xMun><UF>PR</UF></enderEmit></emit>` +
        `<infModal versaoModal="3.00"><rodo><veicTracao><placa>ABC1D23</placa><tara>8000</tara><condutor><xNome>MARIA</xNome><CPF>12345678909</CPF></condutor><tpRod>01</tpRod><tpCar>02</tpCar></veicTracao></rodo></infModal>` +
        `<infDoc><infMunDescarga><cMunDescarga>3550308</cMunDescarga><xMunDescarga>SAO PAULO</xMunDescarga><infNFe><chNFe>${CHAVE_NFE}</chNFe></infNFe></infMunDescarga></infDoc>` +
        `<tot><qNFe>1</qNFe><vCarga>10.00</vCarga><cUnid>01</cUnid><qCarga>5.0000</qCarga></tot></infMDFe></MDFe>` +
        `<protMDFe versao="3.00"><infProt><tpAmb>1</tpAmb><verAplic>RS</verAplic><chMDFe>${CHAVE}</chMDFe><dhRecbto>2024-10-15T10:00:05-03:00</dhRecbto><nProt>${nProt}</nProt><digVal>x</digVal><cStat>100</cStat><xMotivo>Autorizado</xMotivo></infProt></protMDFe></mdfeProc>`;

    itTexto('converte o mdfeProc, deduz a chave e imprime o DAMDFE', async () => {
        const out = path.join(tmp, 'xml.pdf');
        const r = await MDFE_GerarDamdfe({ xml: xml(), outputPath: out });
        expect(r.success).toBe(true);
        const t = pdfTexto(out);
        expect(t).toContain('EMITENTE XML LTDA');
        expect(t).toContain('MARIA');
        expect(t).toContain('941240000000001');
        expect(t).toContain('4124 1011 2223 3300 0181 5800 1000 0000 0111 2345 6786');
    });

    it('também aceita o formato JSON ({ data, chave, outputPath })', async () => {
        const out = path.join(tmp, 'json.pdf');
        const r = await MDFE_GerarDamdfe({ data: { MDFe: mdfe(), protMDFe: prot() }, chave: CHAVE, outputPath: out });
        expect(r.success).toBe(true);
    });
});
