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

import path from 'path';
import libxmljs from 'libxmljs2';
import xml2js from 'xml2js';
import xsdAssembler from 'xsd-assembler';
import { formatarDetEventoApropriacaoCreditoCBS } from '../eventosRtc';

/**
 * Eventos RTC da NT 2026.011 v1.01, onda 1 (produção 18/01/2027):
 * 211122, 211134, 412150 e 412154. Mesmo padrão do teste do e112150.
 */
const PASTA_SCHEMAS = path.resolve(__dirname, '../../../resources/schemas');

const gerarXml = (obj: object): string =>
    new xml2js.Builder({ rootName: 'detEvento', headless: true, renderOpts: { pretty: false } }).buildObject(obj);

const validar = async (schema: string, xml: string) => {
    const xsd = await xsdAssembler.assemble(path.join(PASTA_SCHEMAS, schema));
    const xsdDoc = libxmljs.parseXml(xsd, { baseUrl: `${PASTA_SCHEMAS.split(path.sep).join('/')}/` });
    const xmlDoc = libxmljs.parseXml(xml);
    return { valido: xmlDoc.validate(xsdDoc), erros: xmlDoc.validationErrors.map(e => e.message.trim()) };
};

const base = { $: { versao: '1.00', xmlns: 'http://www.portalfiscal.inf.br/nfe' }, verAplic: 'nfewizard-teste' };

describe('e211122_v1.00.xsd', () => {
    const detEvento = {
        ...base,
        descEvento: 'Solicitação de Apropriação de Crédito de CBS relativo a bens recebidos em devolução de vendas anteriores a janeiro/2027',
        cOrgaoAutor: 41,
        tpAutor: 1,
        gCreditoCBS: [{ $: { nItem: 1 }, vCredCBS: '10.50' }, { $: { nItem: 2 }, vCredCBS: '3.25' }],
    };

    it('aceita o detEvento no leiaute da NT', async () => {
        await expect(validar('e211122_v1.00.xsd', gerarXml(detEvento))).resolves.toEqual({ valido: true, erros: [] });
    });

    it('rejeita tpAutor fora de 1/2, nItem repetido e vCredCBS fora do formato 13v2', async () => {
        expect((await validar('e211122_v1.00.xsd', gerarXml({ ...detEvento, tpAutor: 5 }))).valido).toBe(false);
        expect((await validar('e211122_v1.00.xsd', gerarXml({
            ...detEvento, gCreditoCBS: [{ $: { nItem: 1 }, vCredCBS: '10.50' }, { $: { nItem: 1 }, vCredCBS: '3.25' }],
        }))).valido).toBe(false);
        expect((await validar('e211122_v1.00.xsd', gerarXml({
            ...detEvento, gCreditoCBS: [{ $: { nItem: 1 }, vCredCBS: '10,50' }],
        }))).valido).toBe(false);
    });

    it('exige ao menos um gCreditoCBS', async () => {
        const { gCreditoCBS, ...semGrupo } = detEvento;
        expect((await validar('e211122_v1.00.xsd', gerarXml(semGrupo))).valido).toBe(false);
    });
});

describe('formatarDetEventoApropriacaoCreditoCBS', () => {
    it('move nItem para atributo, ordena os elementos e não altera o objeto recebido', () => {
        const detEvento = {
            gCreditoCBS: [{ vCredCBS: '10.50', nItem: 1 }],
            verAplic: '1.0.0',
            tpAutor: 2,
            cOrgaoAutor: 41,
            descEvento: 'Solicitação de Apropriação de Crédito de CBS relativo a bens recebidos em devolução de vendas anteriores a janeiro/2027',
        };
        const formatado = formatarDetEventoApropriacaoCreditoCBS(detEvento) as any;
        expect(Object.keys(formatado)).toEqual(['descEvento', 'cOrgaoAutor', 'tpAutor', 'verAplic', 'gCreditoCBS']);
        expect(formatado.gCreditoCBS).toEqual([{ $: { nItem: 1 }, vCredCBS: '10.50' }]);
        expect(detEvento.gCreditoCBS).toEqual([{ vCredCBS: '10.50', nItem: 1 }]);
    });
});

describe('e211134_v1.00.xsd', () => {
    const detEvento = {
        ...base,
        descEvento: 'Aceite de crédito na apuração por emissão de nota de débito',
        cOrgaoAutor: 41,
        tpAutor: 2,
        indAceitacao: 1,
    };

    it('aceita o detEvento no leiaute da NT', async () => {
        await expect(validar('e211134_v1.00.xsd', gerarXml(detEvento))).resolves.toEqual({ valido: true, erros: [] });
    });

    it('rejeita tpAutor diferente de 2 e indAceitacao fora de 0/1', async () => {
        expect((await validar('e211134_v1.00.xsd', gerarXml({ ...detEvento, tpAutor: 1 }))).valido).toBe(false);
        expect((await validar('e211134_v1.00.xsd', gerarXml({ ...detEvento, indAceitacao: 2 }))).valido).toBe(false);
    });
});

describe.each([
    ['e412150_v1.00.xsd', 'Apresentação para Desembaraço Fiscal em área incentivada'],
    ['e412154_v1.00.xsd', 'Conclusão do Desembaraço Fiscal em área incentivada'],
])('%s', (schema, descEvento) => {
    const detEvento = { ...base, descEvento, cOrgaoAutor: 13, tpAutor: 5, xObs: 'Desembaraço em área incentivada' };

    it('aceita o detEvento no leiaute da NT, com e sem xObs', async () => {
        await expect(validar(schema, gerarXml(detEvento))).resolves.toEqual({ valido: true, erros: [] });
        const { xObs, ...semObs } = detEvento;
        await expect(validar(schema, gerarXml(semObs))).resolves.toEqual({ valido: true, erros: [] });
    });

    it('rejeita tpAutor diferente de 5 (Fisco) e xObs acima de 255 caracteres', async () => {
        expect((await validar(schema, gerarXml({ ...detEvento, tpAutor: 1 }))).valido).toBe(false);
        expect((await validar(schema, gerarXml({ ...detEvento, xObs: 'a'.repeat(256) }))).valido).toBe(false);
    });
});
