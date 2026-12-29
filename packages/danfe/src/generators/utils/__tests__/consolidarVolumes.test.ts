import { consolidarVolumes } from '../consolidarVolumes';

describe('consolidarVolumes', () => {
    it('soma quantidades e pesos e distingue campos comuns dos variados', () => {
        const volumes = [
            { qVol: 1, esp: 'CAIXA', marca: 'A', nVol: '1/2', pesoB: '15.001', pesoL: '12.100' },
            { qVol: 2, esp: 'CAIXA', marca: 'B', nVol: '2/2', pesoB: '15.002', pesoL: '14.200' },
        ];
        const original = JSON.stringify(volumes);
        expect(consolidarVolumes(volumes)).toEqual({
            qVol: 3, esp: 'CAIXA', marca: 'VARIAS', nVol: 'VARIOS', pesoB: '30.003', pesoL: '26.300',
        });
        expect(JSON.stringify(volumes)).toBe(original);
    });

    it('preserva um volume isolado e não inventa pesos ausentes', () => {
        const volume = { qVol: 1, esp: 'SACO' };
        expect(consolidarVolumes([])).toBeUndefined();
        expect(consolidarVolumes([volume])).toBe(volume);
        expect(consolidarVolumes([volume, { esp: 'CAIXA' }])?.pesoL).toBeUndefined();
    });

    it('ignora campos não informados na comparação e não inventa quantidade', () => {
        expect(consolidarVolumes([{ esp: 'CAIXA', marca: '' }, { marca: 'A' }])).toEqual({
            qVol: undefined, esp: 'CAIXA', marca: 'A', nVol: undefined, pesoB: undefined, pesoL: undefined,
        });
    });
});
