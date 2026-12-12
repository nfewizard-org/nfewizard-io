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

import {
    calcularDVChaveMDFe, montarChaveMDFe, validarChaveMDFe, partesChaveMDFe, autorDaChave, anoMesDeDhEmi,
} from '../MDFeChaveAcesso';
import { gerarQrCodeMDFe } from '../MDFeQrCode';
import { ordenarPorSchema, ordenarInfMDFe } from '../ordenarPorSchema';
import { generateKeyPairSync, createVerify } from 'crypto';

// Exemplo da chave de acesso publicado no MOC (QR Code, emissão normal)
const CHAVE_MOC = '43181207312871000190580010000334041421310776';

describe('MDFeChaveAcesso', () => {
    it('calcula o DV (módulo 11) da chave de exemplo do MOC', () => {
        expect(calcularDVChaveMDFe(CHAVE_MOC.substring(0, 43))).toBe(6);
        expect(validarChaveMDFe(CHAVE_MOC)).toBeUndefined();
    });

    it('monta a chave a partir dos campos do ide', () => {
        const { chave, dv } = montarChaveMDFe({
            cUF: 43, anoMes: '1812', documento: '07312871000190', mod: 58, serie: 1, nMDF: 33404, tpEmis: 1, cMDF: '42131077',
        });
        expect(chave).toBe(CHAVE_MOC);
        expect(dv).toBe(6);
    });

    it('rejeita chave com tamanho, modelo, número ou DV inválidos', () => {
        expect(validarChaveMDFe('123')).toMatch('44 caracteres');
        expect(validarChaveMDFe(CHAVE_MOC.substring(0, 43) + '7')).toMatch('dígito verificador');
        expect(validarChaveMDFe(CHAVE_MOC.substring(0, 20) + '57' + CHAVE_MOC.substring(22))).toMatch('modelo diferente de 58');
        expect(validarChaveMDFe('ab' + CHAVE_MOC.substring(2))).toMatch('formato inválido');
    });

    it('suporta CNPJ alfanumérico (valor = ASCII - 48)', () => {
        const { chave } = montarChaveMDFe({ cUF: 41, anoMes: '2410', documento: '12ABC34501DE35', mod: 58, serie: 1, nMDF: 1, tpEmis: 1, cMDF: '00000002' });
        expect(chave).toHaveLength(44);
        expect(validarChaveMDFe(chave)).toBeUndefined();
        expect(partesChaveMDFe(chave).documento).toBe('12ABC34501DE35');
    });

    it('extrai as partes da chave e identifica o autor padrão (CNPJ ou CPF por série)', () => {
        expect(partesChaveMDFe(CHAVE_MOC)).toMatchObject({ cUF: '43', anoMes: '1812', documento: '07312871000190', mod: '58', serie: '001', nMDF: '000033404', tpEmis: '1', cMDF: '42131077', dv: '6' });
        expect(autorDaChave(CHAVE_MOC)).toEqual({ CNPJ: '07312871000190' });

        const { chave } = montarChaveMDFe({ cUF: 41, anoMes: '2410', documento: '12345678909', mod: 58, serie: 925, nMDF: 1, tpEmis: 1, cMDF: '00000002' });
        expect(autorDaChave(chave)).toEqual({ CPF: '12345678909' });
    });

    it('extrai AAMM de dhEmi sem sofrer efeito de fuso horário', () => {
        expect(anoMesDeDhEmi('2024-12-31T23:30:00-03:00')).toBe('2412');
        expect(anoMesDeDhEmi('2025-01-01T00:10:00+09:00')).toBe('2501');
    });
});

describe('MDFeQrCode', () => {
    it('monta a URL na emissão normal (sem sign)', () => {
        expect(gerarQrCodeMDFe({ url: 'https://dfe-portal.svrs.rs.gov.br/mdfe/qrCode', chMDFe: CHAVE_MOC, tpAmb: 1 }))
            .toBe(`https://dfe-portal.svrs.rs.gov.br/mdfe/qrCode?chMDFe=${CHAVE_MOC}&tpAmb=1`);
    });

    it('acrescenta sign (RSA-SHA1 em Base64 da chave) na contingência', () => {
        const par = generateKeyPairSync('rsa', { modulusLength: 1024 });
        const priv = par.privateKey.export({ type: 'pkcs1', format: 'pem' });
        const qr = gerarQrCodeMDFe({ url: 'http://x/qr', chMDFe: CHAVE_MOC, tpAmb: 2, privateKey: priv });
        const sign = qr.split('&sign=')[1];
        expect(createVerify('RSA-SHA1').update(CHAVE_MOC).verify(par.publicKey, sign, 'base64')).toBe(true);
    });
});

describe('ordenarPorSchema', () => {
    it('reordena recursivamente, trata arrays e preserva chaves desconhecidas ao final', () => {
        const entrada = {
            tot: { cUnid: '01', vCarga: '1.00' },
            emit: { xNome: 'A', CNPJ: '1', enderEmit: { UF: 'PR', xLgr: 'R' } },
            ide: { UFFim: 'SP', cUF: 41, infMunCarrega: [{ xMunCarrega: 'X', cMunCarrega: '1' }] },
            desconhecido: 1,
        };
        const saida: any = ordenarInfMDFe(entrada);

        expect(Object.keys(saida)).toEqual(['ide', 'emit', 'tot', 'desconhecido']);
        expect(Object.keys(saida.ide)).toEqual(['cUF', 'UFFim', 'infMunCarrega']);
        expect(Object.keys(saida.ide.infMunCarrega[0])).toEqual(['cMunCarrega', 'xMunCarrega']);
        expect(Object.keys(saida.emit)).toEqual(['CNPJ', 'xNome', 'enderEmit']);
        expect(Object.keys(saida.emit.enderEmit)).toEqual(['xLgr', 'UF']);
        expect(Object.keys(saida.tot)).toEqual(['vCarga', 'cUnid']);
    });

    it('ignora valores undefined e aceita árvore ausente', () => {
        expect(ordenarPorSchema({ b: 1, a: undefined }, { a: 1, b: 1 })).toEqual({ b: 1 });
        expect(ordenarPorSchema({ z: 1 }, undefined)).toEqual({ z: 1 });
    });
});
