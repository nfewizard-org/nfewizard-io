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

import { MDFEStatusServicoService } from '../MDFEStatusServico/MDFEStatusServicoService';
import { MDFEConsultaProtocoloService } from '../MDFEConsultaProtocolo/MDFEConsultaProtocoloService';
import { MDFEConsultaNaoEncerradosService } from '../MDFEConsultaNaoEncerrados/MDFEConsultaNaoEncerradosService';
import { MDFEDistribuicaoDFeService } from '../MDFEDistribuicaoDFe/MDFEDistribuicaoDFeService';
import { criarDependencias } from '../../__fixtures__/mdfeFixtures';
import pako from 'pako';

const CHAVE = '43181207312871000190580010000334041421310776';

function criar(Classe: any, gerarConsulta: any = {}, axios: any = {}) {
    const { environment, utility, xmlBuilder } = criarDependencias();
    utility.salvaConsulta = jest.fn() as any;
    utility.salvaRetorno = jest.fn() as any;
    (environment as any).getHttpAgent = () => ({});
    return { service: new Classe(environment, utility, xmlBuilder, axios, {}, gerarConsulta), utility };
}

describe('serviços de consulta do MDF-e - XML de entrada válido no schema', () => {
    it('status do serviço', async () => {
        const { service, utility } = criar(MDFEStatusServicoService);
        const xml = (service as any).gerarXml();
        expect(xml).toBe('<consStatServMDFe versao="3.00" xmlns="http://www.portalfiscal.inf.br/mdfe"><tpAmb>2</tpAmb><xServ>STATUS</xServ></consStatServMDFe>');
        await expect(utility.validateSchemaJsBased(xml, 'MDFeStatusServico')).resolves.toMatchObject({ success: true });
    });

    it('consulta situação por chave', async () => {
        const { service, utility } = criar(MDFEConsultaProtocoloService);
        const xml = (service as any).gerarXml(CHAVE);
        expect(xml).toContain(`<xServ>CONSULTAR</xServ><chMDFe>${CHAVE}</chMDFe>`);
        await expect(utility.validateSchemaJsBased(xml, 'MDFeConsultaProtocolo')).resolves.toMatchObject({ success: true });
        expect(() => (service as any).gerarXml(CHAVE.substring(0, 43) + '0')).toThrow('dígito verificador inválido');
    });

    it('consulta de não encerrados por CNPJ ou CPF', async () => {
        const { service, utility } = criar(MDFEConsultaNaoEncerradosService);
        const xml = (service as any).gerarXml({ CNPJ: '07312871000190' });
        expect(xml).toContain('<xServ>CONSULTAR NÃO ENCERRADOS</xServ><CNPJ>07312871000190</CNPJ>');
        await expect(utility.validateSchemaJsBased(xml, 'MDFeConsultaNaoEncerrados')).resolves.toMatchObject({ success: true });

        const cpf = (service as any).gerarXml({ CPF: '12345678909' });
        await expect(utility.validateSchemaJsBased(cpf, 'MDFeConsultaNaoEncerrados')).resolves.toMatchObject({ success: true });

        expect(() => (service as any).gerarXml({})).toThrow('CNPJ ou o CPF');
        expect(() => (service as any).gerarXml({ CNPJ: '07312871000190', CPF: '12345678909' })).toThrow('CNPJ ou o CPF');
        expect(() => (service as any).gerarXml({ CNPJ: '11111111111111' })).toThrow('CNPJ do emitente inválido');
    });

    it('distribuição por último NSU e por NSU (NSU com 15 dígitos)', async () => {
        const { service, utility } = criar(MDFEDistribuicaoDFeService);
        const ult = (service as any).gerarXml({ CNPJ: '07312871000190', distNSU: { ultNSU: 0 } });
        expect(ult).toBe('<distDFeInt versao="1.00" xmlns="http://www.portalfiscal.inf.br/mdfe"><tpAmb>2</tpAmb><CNPJ>07312871000190</CNPJ><distNSU><ultNSU>000000000000000</ultNSU></distNSU></distDFeInt>');
        await expect(utility.validateSchemaJsBased(ult, 'MDFeDistribuicaoDFe')).resolves.toMatchObject({ success: true });

        const cons = (service as any).gerarXml({ CPF: '12345678909', consNSU: { NSU: '123' } });
        expect(cons).toContain('<consNSU><NSU>000000000000123</NSU></consNSU>');
        await expect(utility.validateSchemaJsBased(cons, 'MDFeDistribuicaoDFe')).resolves.toMatchObject({ success: true });

        expect(() => (service as any).gerarXml({ CNPJ: '07312871000190' })).toThrow('distNSU');
        expect(() => (service as any).gerarXml({ CNPJ: '07312871000190', distNSU: { ultNSU: 'abc' } })).toThrow('NSU inválido');
    });
});

describe('MDFEDistribuicaoDFeService - retorno', () => {
    const gz = (xml: string) => Buffer.from(pako.gzip(xml)).toString('base64');
    const proc = `<mdfeProc xmlns="http://www.portalfiscal.inf.br/mdfe" versao="3.00"><MDFe xmlns="http://www.portalfiscal.inf.br/mdfe"><infMDFe Id="MDFe${CHAVE}" versao="3.00"><ide><cUF>43</cUF></ide></infMDFe><Signature xmlns="http://www.w3.org/2000/09/xmldsig#"><x/></Signature></MDFe><protMDFe versao="3.00"><infProt><chMDFe>${CHAVE}</chMDFe><cStat>100</cStat></infProt></protMDFe></mdfeProc>`;
    const evento = `<procEventoMDFe xmlns="http://www.portalfiscal.inf.br/mdfe" versao="3.00"><eventoMDFe versao="3.00"><infEvento Id="ID1"><chMDFe>${CHAVE}</chMDFe><tpEvento>110111</tpEvento></infEvento></eventoMDFe></procEventoMDFe>`;
    const soap = (cStat: string, docs: string) =>
        `<soap:Envelope xmlns:soap="http://www.w3.org/2003/05/soap-envelope"><soap:Body><mdfeDistDFeInteresseResult><retDistDFeInt xmlns="http://www.portalfiscal.inf.br/mdfe" versao="1.00"><tpAmb>2</tpAmb><verAplic>1</verAplic><cStat>${cStat}</cStat><xMotivo>x</xMotivo><dhResp>2024-10-15T10:00:00-03:00</dhResp><ultNSU>000000000000002</ultNSU><maxNSU>000000000000002</maxNSU>${docs}</retDistDFeInt></mdfeDistDFeInteresseResult></soap:Body></soap:Envelope>`;

    function executar(data: string) {
        const gerarConsulta = { gerarConsulta: jest.fn(async (xml: string) => ({ xmlFormated: xml, agent: {}, webServiceUrl: 'u', action: 'a' })) };
        const axios = { post: jest.fn(async () => ({ data })) };
        const { service } = criar(MDFEDistribuicaoDFeService, gerarConsulta, axios);
        return (service as any).Exec({ CNPJ: '07312871000190', distNSU: { ultNSU: 0 } });
    }

    it('descompacta cada docZip e classifica em proc/evento, mantendo o XML original', async () => {
        const r = await executar(soap('138', `<loteDistDFeInt><docZip NSU="000000000000001" schema="procMDFe_v3.00.xsd">${gz(proc)}</docZip><docZip NSU="000000000000002" schema="procEventoMDFe_v3.00.xsd">${gz(evento)}</docZip></loteDistDFeInt>`));

        expect(r.filesList).toEqual([`${CHAVE}-proc-000000000000001`, `${CHAVE}-event-110111-000000000000002`]);
        expect(r.documentos).toHaveLength(2);
        expect(r.documentos[0]).toMatchObject({ nsu: '000000000000001', tipo: 'proc', chMDFe: CHAVE, schema: 'procMDFe_v3.00.xsd' });
        expect(r.documentos[0].xml).toContain('<Signature');
        expect(r.documentos[1]).toMatchObject({ tipo: 'event', chMDFe: CHAVE });
    });

    it('cStat 137 (nenhum documento) devolve lista vazia', async () => {
        const r = await executar(soap('137', ''));
        expect(r.filesList).toEqual([]);
        expect(r.documentos).toEqual([]);
    });
});
