import type { Vol } from '@nfewizard/types/nfe';

export function consolidarVolumes(volumes: Vol[]): Vol | undefined {
    if (volumes.length <= 1) return volumes[0];

    const comum = (campo: 'esp' | 'marca' | 'nVol', varios: string) =>
        volumes.every(v => v[campo] === volumes[0][campo]) ? volumes[0][campo] : varios;

    const peso = (campo: 'pesoB' | 'pesoL') => {
        let gramas = 0;
        let informado = false;
        for (const volume of volumes) {
            const valor = volume[campo];
            if (valor == null || valor === '') continue;
            const texto = String(valor);
            const numero = texto.includes(',') ? texto.replace(/\./g, '').replace(',', '.') : texto;
            gramas += Math.round(Number(numero) * 1000);
            informado = true;
        }
        return informado ? (gramas / 1000).toFixed(3) : undefined;
    };

    return {
        qVol: volumes.reduce((total, v) => total + Number(v.qVol ?? 0), 0),
        esp: comum('esp', 'VARIAS'),
        marca: comum('marca', 'VARIAS'),
        nVol: comum('nVol', 'VARIOS'),
        pesoB: peso('pesoB'),
        pesoL: peso('pesoL'),
    };
}
