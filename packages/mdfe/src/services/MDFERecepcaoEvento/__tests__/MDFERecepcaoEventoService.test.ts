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

import { MDFERecepcaoEventoService } from '../MDFERecepcaoEventoService';
import { MDFECancelamentoService } from '../MDFECancelamentoService';
import { MDFEEncerramentoService } from '../MDFEEncerramentoService';
import { MDFEConfirmacaoServicoService } from '../MDFEConfirmacaoServicoService';
import { MDFEPagamentoOperacaoService } from '../MDFEPagamentoOperacaoService';
import { criarDependencias } from '../../../__fixtures__/mdfeFixtures';

const CHAVE = '43181207312871000190580010000334041421310776';

function criar<T extends typeof MDFERecepcaoEventoService>(Classe: T, gerarConsulta: any = {}, axios: any = {}) {
    const { environment, utility, xmlBuilder } = criarDependencias();
    const service = new (Classe as any)(environment, utility, xmlBuilder, axios, {} as any, gerarConsulta) as MDFERecepcaoEventoService;
    return { service, utility };
}

async function validar(utility: any, xml: string, tpEvento: string) {
    return utility.validateSchemaJsBased(xml, `MDFeEvento_${tpEvento}`);
}

describe('MDFERecepcaoEventoService - montagem e schemas', () => {
    it('cancelamento: Id de 54 posições, autor pelo CNPJ da chave, XML válido (evento + parte específica)', async () => {
        const { service, utility } = criar(MDFECancelamentoService);
        const m = (service as any).montar({
            chMDFe: CHAVE, nSeqEvento: 1, dhEvento: '2024-10-15T10:00:00-03:00',
            detEvento: { xJust: 'Cancelamento por erro de digitacao', nProt: '941240000000001' },
        });

        expect(m.xml).toContain(`Id="ID110111${CHAVE}01"`);
        expect(`ID110111${CHAVE}01`).toHaveLength(54);
        expect(m.xml).toContain('<cOrgao>43</cOrgao>');
        expect(m.xml).toContain('<CNPJ>07312871000190</CNPJ>');
        expect(m.xml).toContain('<tpEvento>110111</tpEvento>');
        expect(m.xml).toContain('<detEvento versaoEvento="3.00"><evCancMDFe><descEvento>Cancelamento</descEvento><nProt>941240000000001</nProt><xJust>');
        await expect(validar(utility, m.detalheXml, '110111')).resolves.toMatchObject({ success: true });
        await expect(utility.validateSchemaJsBased(m.xml, 'MDFeRecepcaoEvento')).resolves.toMatchObject({ success: true });
    });

    it('encerramento: valida o XSD com indEncPorTerceiro e usa nSeqEvento=1', async () => {
        const { service, utility } = criar(MDFEEncerramentoService);
        const m = (service as any).montar({
            chMDFe: CHAVE, dhEvento: '2024-10-15T10:00:00-03:00',
            detEvento: { nProt: '941240000000001', dtEnc: '2024-10-16', cUF: 41, cMun: '4106902', indEncPorTerceiro: 1 },
        });
        expect(m.xml).toContain('<evEncMDFe><descEvento>Encerramento</descEvento><nProt>941240000000001</nProt><dtEnc>2024-10-16</dtEnc><cUF>41</cUF><cMun>4106902</cMun><indEncPorTerceiro>1</indEncPorTerceiro></evEncMDFe>');
        await expect(validar(utility, m.detalheXml, '110112')).resolves.toMatchObject({ success: true });

        expect(() => (service as any).montar({ chMDFe: CHAVE, nSeqEvento: 2, detEvento: m && { nProt: '941240000000001', dtEnc: '2024-10-16', cUF: 41, cMun: '4106902' } }))
            .toThrow('admite somente nSeqEvento=1');
    });

    it('cancelamento: exige justificativa com no mínimo 15 caracteres', () => {
        const { service } = criar(MDFECancelamentoService);
        expect(() => (service as any).montar({ chMDFe: CHAVE, detEvento: { nProt: '941240000000001', xJust: 'curta' } }))
            .toThrow('mínimo 15 caracteres');
    });

    it('confirmação do serviço: exige o autor (contratante) e usa o CNPJ informado', async () => {
        const { service, utility } = criar(MDFEConfirmacaoServicoService);
        expect(() => (service as any).montar({ chMDFe: CHAVE, detEvento: { nProt: '941240000000001' } })).toThrow('informe CNPJ ou CPF do autor');

        const m = (service as any).montar({ chMDFe: CHAVE, CNPJ: '11222333000181', nSeqEvento: 3, detEvento: { nProt: '941240000000001' } });
        expect(m.xml).toContain('<CNPJ>11222333000181</CNPJ>');
        expect(m.xml).toContain(`Id="ID110117${CHAVE}03"`);
        await expect(validar(utility, m.detalheXml, '110117')).resolves.toMatchObject({ success: true });
    });

    it('inclusão de condutor e de DF-e geram XML válido; CPF do condutor é validado', async () => {
        const { MDFEInclusaoCondutorService } = require('../MDFEInclusaoCondutorService');
        const { MDFEInclusaoDFeService } = require('../MDFEInclusaoDFeService');

        const cond = criar(MDFEInclusaoCondutorService);
        const mc = (cond.service as any).montar({ chMDFe: CHAVE, detEvento: { condutor: { xNome: 'MARIA SOUZA', CPF: '12345678909' } } });
        await expect(validar(cond.utility, mc.detalheXml, '110114')).resolves.toMatchObject({ success: true });
        expect(mc.xml).toContain('<descEvento>Inclusao Condutor</descEvento>');
        expect(() => (cond.service as any).montar({ chMDFe: CHAVE, detEvento: { condutor: { xNome: 'X Y', CPF: '12345678900' } } })).toThrow('CPF do condutor inválido');

        const inc = criar(MDFEInclusaoDFeService);
        const mi = (inc.service as any).montar({
            chMDFe: CHAVE,
            detEvento: {
                nProt: '941240000000001', cMunCarrega: '4106902', xMunCarrega: 'CURITIBA',
                infDoc: { cMunDescarga: '3550308', xMunDescarga: 'SAO PAULO', chNFe: '41241011222333000181550010000000011123456780' },
            },
        });
        await expect(validar(inc.utility, mi.detalheXml, '110115')).resolves.toMatchObject({ success: true });
    });

    it('pagamento da operação: valida soma dos componentes e parcelas (K07-K16) e gera XML válido', async () => {
        const { service, utility } = criar(MDFEPagamentoOperacaoService);
        const base = () => ({
            chMDFe: CHAVE,
            detEvento: {
                nProt: '941240000000001',
                infViagens: { qtdViagens: '00001', nroViagem: '00001' },
                infPag: [{
                    xNome: 'CONTRATANTE LTDA', CNPJ: '11222333000181',
                    Comp: [{ tpComp: '01', vComp: '100.00' }, { tpComp: '04', vComp: '900.00' }],
                    vContrato: '1000.00', indPag: 1, vAdiant: '200.00',
                    infPrazo: [{ nParcela: '001', dVenc: '2024-11-15', vParcela: '400.00' }, { nParcela: '002', dVenc: '2024-12-15', vParcela: '400.00' }],
                    infBanc: { PIX: 'chave-pix@exemplo.com' },
                }],
            },
        });
        const m = (service as any).montar(base());
        await expect(validar(utility, m.detalheXml, '110116')).resolves.toMatchObject({ success: true });

        const soma = base(); soma.detEvento.infPag[0].vContrato = '999.00';
        expect(() => (service as any).montar(soma)).toThrow('soma dos componentes');

        const parcelas = base(); parcelas.detEvento.infPag[0].infPrazo[1].vParcela = '100.00';
        expect(() => (service as any).montar(parcelas)).toThrow('vParcela + vAdiant');

        const avista = base(); avista.detEvento.infPag[0].indPag = 0;
        expect(() => (service as any).montar(avista)).toThrow('não admite o grupo infPrazo');

        const venc = base(); venc.detEvento.infPag[0].infPrazo[1].dVenc = '2024-11-01';
        expect(() => (service as any).montar(venc)).toThrow('posterior');
    });

    it('rejeita tpEvento incompatível com o método e chave inválida', () => {
        const { service } = criar(MDFECancelamentoService);
        expect(() => (service as any).montar({ tpEvento: '110112', chMDFe: CHAVE, detEvento: {} })).toThrow('incompatível com este método');
        expect(() => (service as any).montar({ chMDFe: '123', detEvento: { xJust: 'x'.repeat(20), nProt: '1' } })).toThrow('Chave de acesso do MDF-e inválida');
    });

    it('serviço genérico exige tpEvento e rejeita tipo desconhecido', () => {
        const { service } = criar(MDFERecepcaoEventoService);
        expect(() => (service as any).montar({ chMDFe: CHAVE, detEvento: {} })).toThrow('tpEvento é obrigatório');
        expect(() => (service as any).montar({ tpEvento: '999999', chMDFe: CHAVE, detEvento: {} })).toThrow('não suportado');
    });
});

describe('MDFERecepcaoEventoService - transmissão', () => {
    const retorno = (cStat: string) =>
        `<soap:Envelope xmlns:soap="http://www.w3.org/2003/05/soap-envelope"><soap:Body><mdfeRecepcaoEventoResult><retEventoMDFe xmlns="http://www.portalfiscal.inf.br/mdfe" versao="3.00"><infEvento Id="ID941240000000002"><tpAmb>2</tpAmb><verAplic>RS</verAplic><cOrgao>43</cOrgao><cStat>${cStat}</cStat><xMotivo>Evento registrado e vinculado a MDF-e</xMotivo><chMDFe>${CHAVE}</chMDFe><tpEvento>110111</tpEvento><xEvento>Cancelamento</xEvento><nSeqEvento>1</nSeqEvento><dhRegEvento>2024-10-15T10:01:00-03:00</dhRegEvento><nProt>941240000000002</nProt></infEvento></retEventoMDFe></mdfeRecepcaoEventoResult></soap:Body></soap:Envelope>`;

    it('envia o evento sem compactação e devolve protocolo e procEventoMDFe', async () => {
        let enviado = '';
        const gerarConsulta = { gerarConsulta: jest.fn(async (xml: string, metodo: string, _a: boolean, versao: string, _m: string, _r: boolean, _t: string, tag: string) => {
            enviado = xml;
            expect([metodo, versao, tag]).toEqual(['MDFeRecepcaoEvento', '3.00', 'mdfeDadosMsg']);
            return { xmlFormated: xml, agent: {}, webServiceUrl: 'u', action: 'a' };
        }) };
        const axios = { post: jest.fn(async () => ({ data: retorno('135') })) };
        const { service } = criar(MDFECancelamentoService, gerarConsulta, axios);
        (service as any).utility.salvaConsulta = jest.fn();
        (service as any).utility.salvaRetorno = jest.fn();
        (service as any).environment.getHttpAgent = () => ({});

        const r = await service.Exec({ evento: { chMDFe: CHAVE, detEvento: { nProt: '941240000000001', xJust: 'Cancelamento por erro de digitacao' } } } as any);

        expect(enviado).toMatch(/^<eventoMDFe /);
        expect(r.success).toBe(true);
        expect(r.xMotivos).toEqual([{ chMDFe: CHAVE, tpEvento: 'Cancelamento', cStat: '135', xMotivo: 'Evento registrado e vinculado a MDF-e' }]);
        expect(r.response[0].nProt).toBe('941240000000002');
        expect(r.response[0].xmlProc).toMatch(/^<\?xml version="1.0" encoding="UTF-8"\?><procEventoMDFe versao="3.00" xmlns="http:\/\/www.portalfiscal.inf.br\/mdfe"><eventoMDFe/);
        expect(r.response[0].xmlProc).toMatch(/<\/retEventoMDFe><\/procEventoMDFe>$/);
    });

    it('não envia quando a parte específica não passa no schema', async () => {
        const gerarConsulta = { gerarConsulta: jest.fn() };
        const { service } = criar(MDFEEncerramentoService, gerarConsulta, { post: jest.fn() });
        (service as any).utility.salvaConsulta = jest.fn();
        (service as any).utility.salvaRetorno = jest.fn();

        await expect(service.Exec({ evento: { chMDFe: CHAVE, detEvento: { nProt: '941240000000001', dtEnc: '16/10/2024', cUF: 41, cMun: '4106902' } } } as any))
            .rejects.toThrow();
        expect(gerarConsulta.gerarConsulta).not.toHaveBeenCalled();
    });
});
