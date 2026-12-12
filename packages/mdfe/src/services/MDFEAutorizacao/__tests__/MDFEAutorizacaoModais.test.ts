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


import { MDFEAutorizacaoService } from '../MDFEAutorizacaoService';
import { criarDependencias, mdfeRodoviario } from '../../../__fixtures__/mdfeFixtures';

/** Cada modal é montado a partir do seu grupo e validado contra o XSD do próprio modal (o infModal é xs:any no schema principal). */
const MODAIS: Array<{ nome: string; modal: number; infModal: any }> = [
    {
        nome: 'aéreo', modal: 2,
        infModal: { aereo: { nac: '0001', matr: 'PTABC', nVoo: 'AB1234', cAerEmb: 'SBCT', cAerDes: 'SBGR', dVoo: '2024-10-15' } },
    },
    {
        nome: 'aquaviário', modal: 3,
        infModal: {
            aquav: {
                irin: 'ABC123', tpEmb: '01', cEmbar: 'EMB001', xEmbar: 'NAVIO TESTE', nViag: '100',
                cPrtEmb: 'BRPNG', cPrtDest: 'BRSSZ', tpNav: 0,
                infTermCarreg: [{ cTermCarreg: 'TERM0001', xTermCarreg: 'TERMINAL PARANAGUA' }],
            },
        },
    },
    {
        nome: 'ferroviário', modal: 4,
        infModal: {
            ferrov: {
                vag: [{ nVag: '12345678', serie: 'ABC', pesoBC: '50.000', pesoR: '48.000', TU: '60.000' }],
                trem: { xOri: 'CWB', xPref: 'T001', xDest: 'PNG', qVag: '1' },
            },
        },
    },
];

describe('MDFEAutorizacaoService - modais aéreo, aquaviário e ferroviário', () => {
    it.each(MODAIS)('modal $nome: XML do MDF-e e do modal válidos nos schemas oficiais', async ({ modal, infModal }) => {
        const { environment, utility, xmlBuilder } = criarDependencias();
        const service = new MDFEAutorizacaoService(environment, utility, xmlBuilder, {} as any, {} as any, {} as any);

        const mdfe = mdfeRodoviario().MDFe;
        mdfe.infMDFe.ide.modal = modal;
        mdfe.infMDFe.infModal = infModal;

        const montado = service.montar(mdfe);

        await expect(utility.validateSchemaJsBased(montado.xmlAssinado, 'MDFeAutorizacaoXml')).resolves.toMatchObject({ success: true });
        await expect(utility.validateSchemaJsBased(montado.modalXml, montado.modalSchema)).resolves.toMatchObject({ success: true });
    });

    it('reporta erro do modal (rodoviário sem veicTracao) no XSD do modal, não no do MDF-e', async () => {
        const { environment, utility, xmlBuilder } = criarDependencias();
        const service = new MDFEAutorizacaoService(environment, utility, xmlBuilder, {} as any, {} as any, {} as any);

        const mdfe = mdfeRodoviario().MDFe;
        delete mdfe.infMDFe.infModal.rodo.veicTracao;

        const montado = service.montar(mdfe);
        await expect(utility.validateSchemaJsBased(montado.xmlAssinado, 'MDFeAutorizacaoXml')).resolves.toMatchObject({ success: true });
        await expect(utility.validateSchemaJsBased(montado.modalXml, montado.modalSchema)).rejects.toMatchObject({ success: false });
        await expect(service.ExecGerarXml({ MDFe: mdfe })).rejects.toThrow(/veicTracao|rodo/i);
    });
});
