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

/**
 * Ordem dos filhos de `ide` no leiaute da NF-e/NFC-e (leiauteNFe_v4.00.xsd do
 * Pacote de Liberação 010h), igual nos modelos 55 e 65.
 */
const ORDEM_IDE = [
    'cUF', 'cNF', 'natOp', 'mod', 'serie', 'nNF', 'dhEmi', 'dhSaiEnt', 'dPrevEntrega', 'tpNF',
    'idDest', 'cMunFG', 'cMunFGIBS', 'tpImp', 'tpEmis', 'cDV', 'tpAmb', 'finNFe', 'tpNFDebito',
    'tpNFCredito', 'indFinal', 'indPres', 'indIntermed', 'cIndOp', 'procEmi', 'verProc', 'dhCont',
    'xJust', 'NFref', 'gCompraGov', 'gPagAntecipado',
];

/**
 * Coloca os filhos de `ide` na ordem do leiaute.
 *
 * A lib calcula o `cDV` e preenche o `verProc` quando não vêm no payload. Como o
 * xml2js serializa as chaves na ordem do objeto, esses campos iam para o fim de
 * `ide` e o schema rejeitava a nota ("conteúdo inválido começando com tpAmb. Era
 * esperado um dos cDV"). Chaves fora do leiaute ficam no fim, na ordem original.
 * Altera o objeto recebido.
 */
export const ordenarIde = (ide: unknown): void => {
    if (typeof ide !== 'object' || ide === null || Array.isArray(ide)) return;

    const obj = ide as Record<string, any>;
    const chaves = Object.keys(obj);
    const ordenadas = [
        ...ORDEM_IDE.filter(chave => chaves.includes(chave)),
        ...chaves.filter(chave => !ORDEM_IDE.includes(chave)),
    ];
    const valores = ordenadas.map(chave => obj[chave]);
    ordenadas.forEach(chave => delete obj[chave]);
    ordenadas.forEach((chave, i) => { obj[chave] = valores[i]; });
};
