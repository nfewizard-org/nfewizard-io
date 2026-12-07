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
import { ordenarIde } from '../ordenarIde';

describe('ordenarIde', () => {
    it('deve colocar o cDV calculado entre tpEmis e tpAmb e o verProc depois do procEmi', () => {
        const ide: Record<string, any> = {
            cUF: 41, cNF: '83341827', natOp: 'Venda', mod: 55, serie: '1', nNF: '3403',
            dhEmi: '2026-11-17T10:00:00-03:00', tpNF: 1, idDest: 1, cMunFG: 4115200, tpImp: 1,
            tpEmis: 1, tpAmb: 2, finNFe: 1, indFinal: 1, indPres: 1, procEmi: 0, NFref: { refNFe: '1' },
        };
        ide.cDV = 7;
        ide.verProc = '1.0.0.0';

        ordenarIde(ide);

        expect(Object.keys(ide)).toEqual([
            'cUF', 'cNF', 'natOp', 'mod', 'serie', 'nNF', 'dhEmi', 'tpNF', 'idDest', 'cMunFG', 'tpImp',
            'tpEmis', 'cDV', 'tpAmb', 'finNFe', 'indFinal', 'indPres', 'procEmi', 'verProc', 'NFref',
        ]);
        expect(ide.cDV).toBe(7);
    });

    it('não deve mudar um ide que já está na ordem do leiaute', () => {
        const ide = { cUF: 35, tpEmis: 1, cDV: 0, tpAmb: 2, procEmi: 0, verProc: 'app' };

        ordenarIde(ide);

        expect(Object.keys(ide)).toEqual(['cUF', 'tpEmis', 'cDV', 'tpAmb', 'procEmi', 'verProc']);
    });

    it('deve manter no fim, na ordem original, as chaves que não estão no leiaute', () => {
        const ide = { campoB: 1, cUF: 35, campoA: 2, tpAmb: 2 };

        ordenarIde(ide);

        expect(Object.keys(ide)).toEqual(['cUF', 'tpAmb', 'campoB', 'campoA']);
    });

    it('deve ignorar valores que não são objetos', () => {
        expect(() => ordenarIde(undefined)).not.toThrow();
        expect(() => ordenarIde(null)).not.toThrow();
        expect(() => ordenarIde([1, 2])).not.toThrow();
    });
});
