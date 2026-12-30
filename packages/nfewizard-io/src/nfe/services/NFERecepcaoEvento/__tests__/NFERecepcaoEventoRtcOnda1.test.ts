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

import NFERecepcaoEventoService from '../NFERecepcaoEventoService';

/**
 * Roteamento dos eventos RTC da NT 2026.011 v1.01, onda 1: o 211122 é autorizado no
 * Ambiente Nacional e os demais (211134, 412150, 412154) na SVRS, como o 112150.
 */
const criarServico = () => {
    const environment: any = { getConfig: () => ({ nfe: { ambiente: 2 }, dfe: { UF: 'PR' } }) };
    return new NFERecepcaoEventoService(environment, {} as any, {} as any, {} as any, {} as any, {} as any);
};

const evento = (tpEvento: string) => ({ tpEvento }) as any;
const cancelamento = (tpEventoAut: string) => ({ tpEvento: '110001', detEvento: { tpEventoAut } }) as any;

describe('NFERecepcaoEventoService - roteamento NT 2026.011 onda 1', () => {
    it('separa 211122 para o Ambiente Nacional e 211134/412150/412154 para a SVRS', () => {
        const servico: any = criarServico();
        const { nacional, svrs, regional } = servico.separaEventosPorAmbiente([
            evento('211122'), evento('211134'), evento('412150'), evento('412154'),
            evento('112150'), evento('210210'), evento('110111'),
        ]);
        expect(nacional.map((e: any) => e.tpEvento)).toEqual(['211122', '210210']);
        expect(svrs.map((e: any) => e.tpEvento)).toEqual(['211134', '412150', '412154', '112150']);
        expect(regional.map((e: any) => e.tpEvento)).toEqual(['110111']);
    });

    it('reconhece o 211122 como Ambiente Nacional e os demais da onda 1 não', () => {
        const servico: any = criarServico();
        expect(servico.isAmbienteNacional('211122')).toBe(true);
        expect(servico.isAmbienteNacional('211134')).toBe(false);
        expect(servico.isAmbienteNacional('412150')).toBe(false);
        expect(servico.isAmbienteNacional('412154')).toBe(false);
    });

    it('roteia o cancelamento (110001) pelo autorizador do evento cancelado (P23-10 v1.01)', () => {
        const servico: any = criarServico();
        const { nacional, svrs, regional } = servico.separaEventosPorAmbiente([
            cancelamento('211122'), cancelamento('412150'), cancelamento('412154'), cancelamento('112150'),
        ]);
        expect(nacional.map((e: any) => e.detEvento.tpEventoAut)).toEqual(['211122']);
        expect(svrs.map((e: any) => e.detEvento.tpEventoAut)).toEqual(['412150', '412154', '112150']);
        expect(regional).toEqual([]);
    });

    it('nomeia os quatro eventos da onda 1 no retorno', () => {
        const servico: any = criarServico();
        expect(servico.getTipoEventoName('211134')).toBe('Aceite de crédito na apuração por emissão de nota de débito');
        expect(servico.getTipoEventoName('412150')).toBe('Apresentação para Desembaraço Fiscal em área incentivada');
        expect(servico.getTipoEventoName('412154')).toBe('Conclusão do Desembaraço Fiscal em área incentivada');
        expect(servico.getTipoEventoName('211122')).toContain('Crédito de CBS');
    });
});
