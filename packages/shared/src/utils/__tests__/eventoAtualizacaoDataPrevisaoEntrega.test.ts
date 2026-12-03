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

/**
 * Evento 112150 - Atualização da Data de Previsão de Entrega (NT 2025.002-RTC v1.53, item 8.18).
 */
const PASTA_SCHEMAS = path.resolve(__dirname, '../../../resources/schemas');

const gerarXml = (obj: object): string =>
    new xml2js.Builder({ rootName: 'detEvento', headless: true, renderOpts: { pretty: false } }).buildObject(obj);

const validar = async (xml: string) => {
    const xsd = await xsdAssembler.assemble(path.join(PASTA_SCHEMAS, 'e112150_v1.00.xsd'));
    const xsdDoc = libxmljs.parseXml(xsd, { baseUrl: `${PASTA_SCHEMAS.split(path.sep).join('/')}/` });
    const xmlDoc = libxmljs.parseXml(xml);
    return { valido: xmlDoc.validate(xsdDoc), erros: xmlDoc.validationErrors.map(e => e.message.trim()) };
};

const detEvento = {
    $: { versao: '1.00', xmlns: 'http://www.portalfiscal.inf.br/nfe' },
    descEvento: 'Atualização da Data de Previsão de Entrega',
    cOrgaoAutor: 41,
    tpAutor: 1,
    verAplic: 'nfewizard-teste',
    dPrevEntrega: '2026-12-20',
};

describe('e112150_v1.00.xsd', () => {
    it('aceita o detEvento no leiaute da NT', async () => {
        await expect(validar(gerarXml(detEvento))).resolves.toEqual({ valido: true, erros: [] });
    });

    it('rejeita tpAutor diferente de 1, descrição diferente e data fora do formato AAAA-MM-DD', async () => {
        expect((await validar(gerarXml({ ...detEvento, tpAutor: 2 }))).valido).toBe(false);
        expect((await validar(gerarXml({ ...detEvento, descEvento: 'Outro evento' }))).valido).toBe(false);
        expect((await validar(gerarXml({ ...detEvento, dPrevEntrega: '20/12/2026' }))).valido).toBe(false);
    });

    it('exige o dPrevEntrega', async () => {
        const { dPrevEntrega, ...semData } = detEvento;
        expect((await validar(gerarXml(semData))).valido).toBe(false);
    });

    it('exige a ordem dos elementos do leiaute', async () => {
        const { dPrevEntrega, ...resto } = detEvento;
        expect((await validar(gerarXml({ $: resto.$, dPrevEntrega, ...resto }))).valido).toBe(false);
    });
});
