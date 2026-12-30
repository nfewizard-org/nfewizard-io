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
 * Eventos RTC da NT 2026.011 (onda 1: 211122, 211134, 412150 e 412154), NF-e modelo 55.
 *
 * No leiaute do 211122, nItem é atributo do gCreditoCBS. O tipo da lib traz esse atributo
 * como campo comum; aqui ele passa para `$`, que o xml2js grava como atributo, e os
 * elementos do detEvento seguem a ordem do schema e211122_v1.00.xsd (o xml2js segue a
 * ordem das chaves do objeto). Mesmo padrão do formatarDetEventoVinculacaoPagamento.
 */

type Objeto = Record<string, any>;

/** Elementos do detEvento do 211122, na ordem do schema e211122_v1.00.xsd. */
const FILHOS_DET_EVENTO_211122 = ['descEvento', 'cOrgaoAutor', 'tpAutor', 'verAplic', 'gCreditoCBS'];

const ehObjeto = (valor: unknown): valor is Objeto =>
    typeof valor === 'object' && valor !== null && !Array.isArray(valor);

/** Cópia de `obj` com as chaves de `ordem` primeiro; as demais ficam no fim, na ordem original. */
const copiarNaOrdem = (obj: Objeto, ordem: readonly string[]): Objeto => {
    const chaves = Object.keys(obj);
    const conhecidas = ordem.filter(chave => chaves.includes(chave));
    const demais = chaves.filter(chave => !ordem.includes(chave));
    return Object.fromEntries([...conhecidas, ...demais].map(chave => [chave, obj[chave]]));
};

/** Cópia de um gCreditoCBS com `nItem` em `$` (atributo) e os demais campos como elementos. */
const montarGCreditoCBS = (gCreditoCBS: unknown): unknown => {
    if (!ehObjeto(gCreditoCBS)) return gCreditoCBS;

    const { $, nItem, ...campos } = gCreditoCBS;
    const atributosXml: Objeto = ehObjeto($) ? { ...$ } : {};
    if (nItem !== undefined) atributosXml.nItem = nItem;

    return Object.keys(atributosXml).length > 0 ? { $: atributosXml, ...campos } : campos;
};

/**
 * Devolve uma cópia do `detEvento` do 211122 pronta para o xml2js: `nItem` vira atributo
 * de cada `gCreditoCBS` e os elementos seguem a ordem do schema e211122.
 * Não altera o objeto recebido.
 */
export const formatarDetEventoApropriacaoCreditoCBS = <T>(detEvento: T): T => {
    if (!ehObjeto(detEvento) || !('gCreditoCBS' in detEvento)) return detEvento;

    const gCreditoCBS = Array.isArray(detEvento.gCreditoCBS)
        ? detEvento.gCreditoCBS.map(montarGCreditoCBS)
        : montarGCreditoCBS(detEvento.gCreditoCBS);
    return copiarNaOrdem({ ...detEvento, gCreditoCBS }, FILHOS_DET_EVENTO_211122) as T;
};
