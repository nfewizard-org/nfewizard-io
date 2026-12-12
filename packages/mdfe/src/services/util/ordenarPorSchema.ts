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

import { ORDEM_SCHEMA, OrdemSchema } from './mdfeSchemaOrder.js';

/**
 * Reposiciona as chaves de `valor` conforme a sequência do schema (`xs:sequence`), recursivamente.
 * Chaves desconhecidas e atributos (`$`) são preservados ao final, sem alteração, para que o
 * validador de schema aponte o campo indevido em vez de a lib descartá-lo silenciosamente.
 */
export function ordenarPorSchema<T>(valor: T, ordem: OrdemSchema | undefined): T {
    if (valor === null || valor === undefined || typeof valor !== 'object' || !ordem) return valor;
    if (Array.isArray(valor)) return valor.map(item => ordenarPorSchema(item, ordem)) as unknown as T;

    const origem = valor as Record<string, any>;
    const resultado: Record<string, any> = {};

    for (const chave of Object.keys(ordem)) {
        if (!(chave in origem) || origem[chave] === undefined) continue;
        const filha = ordem[chave];
        resultado[chave] = filha === 1 || '__any__' in (filha as object)
            ? origem[chave]
            : ordenarPorSchema(origem[chave], filha as OrdemSchema);
    }
    for (const chave of Object.keys(origem)) {
        if (!(chave in resultado) && origem[chave] !== undefined) resultado[chave] = origem[chave];
    }
    return resultado as T;
}

/** Ordena o conteúdo de `infMDFe` (ide, emit, infDoc, tot...). */
export const ordenarInfMDFe = <T>(infMDFe: T): T => ordenarPorSchema(infMDFe, ORDEM_SCHEMA.MDFe);

/** Ordena o grupo específico de um modal (`rodo`, `aereo`, `aquav` ou `ferrov`). */
export const ordenarModal = <T>(modal: T, tag: 'rodo' | 'aereo' | 'aquav' | 'ferrov'): T => ordenarPorSchema(modal, ORDEM_SCHEMA[tag]);

/** Ordena o grupo específico de um evento (`evCancMDFe`, `evEncMDFe`...). */
export const ordenarEvento = <T>(detalhe: T, tag: string): T => ordenarPorSchema(detalhe, ORDEM_SCHEMA[tag]);
