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
 * O xml2js serializa as chaves na ordem em que estão no objeto. A lib calcula o `cDV` depois que o
 * `ide` já foi montado, então ele cairia no fim do grupo e o XSD rejeitaria o XML
 * ("Era esperado um dos cDV"). Esta função recoloca os filhos do `ide` na ordem do leiaute
 * (leiauteNFe_v4.00.xsd). Chaves desconhecidas ficam no fim, na ordem original.
 */
const ORDEM_IDE = [
    'cUF', 'cNF', 'natOp', 'mod', 'serie', 'nNF', 'dhEmi', 'dhSaiEnt', 'dPrevEntrega', 'tpNF', 'idDest',
    'cMunFG', 'cMunFGIBS', 'tpImp', 'tpEmis', 'cDV', 'tpAmb', 'finNFe', 'tpNFDebito', 'tpNFCredito',
    'indFinal', 'indPres', 'indIntermed', 'cIndOp', 'procEmi', 'verProc', 'dhCont', 'xJust',
    'NFref', 'gCompraGov', 'gPagAntecipado',
];

export const ordenarIde = (infNFe: unknown): void => {
    const ide = (infNFe as any)?.ide;
    if (typeof ide !== 'object' || ide === null || Array.isArray(ide)) return;

    const chaves = Object.keys(ide);
    const ordenadas = [
        ...ORDEM_IDE.filter(chave => chaves.includes(chave)),
        ...chaves.filter(chave => !ORDEM_IDE.includes(chave)),
    ];
    const valores = ordenadas.map(chave => ide[chave]);
    chaves.forEach(chave => delete ide[chave]);
    ordenadas.forEach((chave, i) => { ide[chave] = valores[i]; });
};
