import { ordenarIde } from '../ordenarIde';

describe('ordenarIde', () => {
    it('coloca cDV entre tpEmis e tpAmb mesmo quando foi acrescentado no fim', () => {
        const infNFe: any = {
            ide: { cUF: 35, cNF: '1', natOp: 'x', mod: 55, serie: 1, nNF: 1, dhEmi: 'd', tpNF: 1, idDest: 1, cMunFG: 1, tpImp: 1, tpEmis: 1, tpAmb: 2, finNFe: 1, indFinal: 1, indPres: 1, procEmi: 0, verProc: '1', NFref: [], cDV: 5 },
        };
        ordenarIde(infNFe);
        const k = Object.keys(infNFe.ide);
        expect(k.indexOf('cDV')).toBe(k.indexOf('tpEmis') + 1);
        expect(k.indexOf('tpAmb')).toBe(k.indexOf('cDV') + 1);
        expect(k.indexOf('NFref')).toBeGreaterThan(k.indexOf('verProc'));
    });
    it('mantém chaves desconhecidas no fim e ignora entradas inválidas', () => {
        const infNFe: any = { ide: { xFoo: 1, tpAmb: 2, cDV: 1 } };
        ordenarIde(infNFe);
        expect(Object.keys(infNFe.ide)).toEqual(['cDV', 'tpAmb', 'xFoo']);
        expect(() => ordenarIde(undefined)).not.toThrow();
    });
    it('não altera um ide que já está na ordem do leiaute', () => {
        const ide = { cUF: 35, tpEmis: 1, cDV: 0, tpAmb: 2, procEmi: 0, verProc: 'app' };
        ordenarIde({ ide });
        expect(Object.keys(ide)).toEqual(['cUF', 'tpEmis', 'cDV', 'tpAmb', 'procEmi', 'verProc']);
    });

    it('coloca o verProc padrão depois do procEmi e antes do NFref', () => {
        const infNFe: any = { ide: { tpEmis: 1, tpAmb: 2, procEmi: 0, NFref: [{ refNFe: '1' }] } };
        infNFe.ide.verProc = '1.0.0.0';
        ordenarIde(infNFe);
        expect(Object.keys(infNFe.ide)).toEqual(['tpEmis', 'tpAmb', 'procEmi', 'verProc', 'NFref']);
    });
});
