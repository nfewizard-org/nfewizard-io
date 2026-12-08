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
import { ordenarCamposSimplesNacional } from '../ordenarCamposSimplesNacional';

describe('ordenarCamposSimplesNacional (NT 2026.005)', () => {
    it('deve colocar o tpRegimeIBSCBS logo depois do CRT e antes do ISUFEmit', () => {
        const infNFe = {
            emit: { tpRegimeIBSCBS: 4, CNPJ: '12345678000195', xNome: 'EMITENTE', IE: '123', CRT: 3, ISUFEmit: '123456789' },
        };

        ordenarCamposSimplesNacional(infNFe);

        expect(Object.keys(infNFe.emit)).toEqual(['CNPJ', 'xNome', 'IE', 'CRT', 'tpRegimeIBSCBS', 'ISUFEmit']);
        expect(infNFe.emit.tpRegimeIBSCBS).toBe(4);
    });

    it('deve manter o tpRegimeIBSCBS no fim do emit quando não houver ISUFEmit', () => {
        const infNFe = { emit: { CNPJ: '12345678000195', tpRegimeIBSCBS: 1, xNome: 'EMITENTE', CRT: 1 } };

        ordenarCamposSimplesNacional(infNFe);

        expect(Object.keys(infNFe.emit)).toEqual(['CNPJ', 'xNome', 'CRT', 'tpRegimeIBSCBS']);
    });

    it('deve colocar o cAtivSN antes de DI e dos grupos específicos do produto', () => {
        const prod = { cProd: '1', vProd: '10.00', indTot: 1, indBemMovelUsado: 1, DI: {}, rastro: {}, comb: {}, cAtivSN: '01' };

        ordenarCamposSimplesNacional({ det: [{ prod }] });

        expect(Object.keys(prod)).toEqual(['cProd', 'vProd', 'indTot', 'indBemMovelUsado', 'cAtivSN', 'DI', 'rastro', 'comb']);
    });

    it('deve aceitar det como objeto único', () => {
        const prod = { cAtivSN: '90', cProd: '1', indTot: 1 };

        ordenarCamposSimplesNacional({ det: { prod } });

        expect(Object.keys(prod)).toEqual(['cProd', 'indTot', 'cAtivSN']);
    });

    it('deve colocar o gTribSN do item depois do gIBSCBS e antes do gEstornoCred e do crédito presumido', () => {
        const IBSCBS = {
            gTribSN: { gCBSSN: { vCBSSN: '0.50', pCBSSN: '5.0000' }, gIBSSN: { vIBSSN: '0.20', pIBSSN: '2.0000' } },
            CST: '000',
            cClassTrib: '000001',
            gIBSCBS: {},
            gEstornoCred: {},
            gCredPresOper: {},
        };

        ordenarCamposSimplesNacional({ det: [{ $: { nItem: 1 }, prod: {}, imposto: { IBSCBS } }] });

        expect(Object.keys(IBSCBS)).toEqual(['CST', 'cClassTrib', 'gIBSCBS', 'gTribSN', 'gEstornoCred', 'gCredPresOper']);
        expect(Object.keys(IBSCBS.gTribSN)).toEqual(['gIBSSN', 'gCBSSN']);
        expect(Object.keys(IBSCBS.gTribSN.gIBSSN)).toEqual(['pIBSSN', 'vIBSSN']);
        expect(Object.keys(IBSCBS.gTribSN.gCBSSN)).toEqual(['pCBSSN', 'vCBSSN']);
    });

    it('deve colocar o gTribSN dos totais como último filho do IBSCBSTot', () => {
        const IBSCBSTot = { gTribSN: { vCBSSN: '0.50', vIBSSN: '0.20' }, vBCIBSCBS: '10.00', gIBS: {}, gCBS: {}, gEstornoCred: {} };

        ordenarCamposSimplesNacional({ total: { ICMSTot: {}, IBSCBSTot } });

        expect(Object.keys(IBSCBSTot)).toEqual(['vBCIBSCBS', 'gIBS', 'gCBS', 'gEstornoCred', 'gTribSN']);
        expect(Object.keys(IBSCBSTot.gTribSN)).toEqual(['vIBSSN', 'vCBSSN']);
    });

    it('não deve alterar objetos sem os campos da NT', () => {
        const infNFe = {
            emit: { CNPJ: '12345678000195', xNome: 'EMITENTE', CRT: 3 },
            det: [{ $: { nItem: 1 }, prod: { cProd: '1', indTot: 1 }, imposto: { IBSCBS: { CST: '000', cClassTrib: '000001', gIBSCBS: {} } } }],
            total: { ICMSTot: {}, IBSCBSTot: { vBCIBSCBS: '10.00', gIBS: {}, gCBS: {} } },
        };
        const antes = JSON.stringify(infNFe);

        ordenarCamposSimplesNacional(infNFe);

        expect(JSON.stringify(infNFe)).toBe(antes);
    });

    it('deve ignorar entradas vazias ou sem os grupos esperados', () => {
        expect(() => ordenarCamposSimplesNacional(undefined)).not.toThrow();
        expect(() => ordenarCamposSimplesNacional({})).not.toThrow();
        expect(() => ordenarCamposSimplesNacional({ det: [null, { imposto: null }], total: null })).not.toThrow();
    });
});

describe('ordenarCamposRtcV160 (NT 2025.002 v1.60)', () => {
    it('posiciona os grupos novos do emit, do dest e do prod', () => {
        const infNFe: any = {
            emit: { gContranotaPR: { cIndOpCN: 1 }, gIdentificacaoAdicional: { CPFAdicional: '1' }, CNPJ: '1', CRT: 3 },
            dest: { gIdentificacaoAdicional: { CNPJAdicional: '1' }, cCIBObra: '1', CNPJ: '1', email: 'a@b.c' },
            det: [{ prod: { identProd: { cIdentProd: 'AB', tpIdentProd: '99' }, nDPI: '1', cProd: '1', EXTIPI: '01', CFOP: 5102, nRECOPI: '1' } }],
        };

        ordenarCamposSimplesNacional(infNFe);

        expect(Object.keys(infNFe.emit)).toEqual(['CNPJ', 'CRT', 'gIdentificacaoAdicional', 'gContranotaPR']);
        expect(Object.keys(infNFe.dest)).toEqual(['CNPJ', 'email', 'cCIBObra', 'gIdentificacaoAdicional']);
        expect(Object.keys(infNFe.det[0].prod)).toEqual(['cProd', 'EXTIPI', 'nDPI', 'CFOP', 'nRECOPI', 'identProd']);
        expect(Object.keys(infNFe.det[0].prod.identProd)).toEqual(['tpIdentProd', 'cIdentProd']);
    });

    it('posiciona dPerda, xDecPag, competApur, gRedBC e indTransicao408 nos grupos do IBS/CBS', () => {
        const IBSCBS: any = {
            gEstornoCred: { dPerda: 'x', vCBSEstCred: '1', vIBSEstCred: '2' },
            gCredPresOper: { xDecPag: 'x', gIBSCredPres: {}, cCredPres: 1, vBCCredPres: '1' },
            gTransfCred: { vCBS: '1', competApur: '2026-11', vIBS: '1' },
            gIBSCBS: { gRedBC: { vRedBCCBS: '1', vRedBCIBS: '1' }, gCBS: { pCBS: '1', vCBS: '1', indTransicao408: 1 }, gIBSUF: {}, vBC: '1' },
        };
        ordenarCamposSimplesNacional({ det: { imposto: { IBSCBS } } });

        expect(Object.keys(IBSCBS.gEstornoCred)).toEqual(['vIBSEstCred', 'vCBSEstCred', 'dPerda']);
        expect(Object.keys(IBSCBS.gCredPresOper)).toEqual(['vBCCredPres', 'cCredPres', 'xDecPag', 'gIBSCredPres']);
        expect(Object.keys(IBSCBS.gTransfCred)).toEqual(['competApur', 'vIBS', 'vCBS']);
        expect(Object.keys(IBSCBS.gIBSCBS.gRedBC)).toEqual(['vRedBCIBS', 'vRedBCCBS']);
        expect(Object.keys(IBSCBS.gIBSCBS.gCBS)).toEqual(['pCBS', 'indTransicao408', 'vCBS']);
    });

    it('coloca DFeReferenciado e gPagAntecipado por último no det, depois do vItem', () => {
        const det: any = { gPagAntecipado: {}, DFeReferenciado: [{ indRefPerda: 1, chaveAcesso: 'x' }], vItem: 1, prod: {} };
        ordenarCamposSimplesNacional({ det: [det] });


        expect(Object.keys(det).slice(-2)).toEqual(['DFeReferenciado', 'gPagAntecipado']);
        expect(Object.keys(det.DFeReferenciado[0])).toEqual(['chaveAcesso', 'indRefPerda']);
    });
});
