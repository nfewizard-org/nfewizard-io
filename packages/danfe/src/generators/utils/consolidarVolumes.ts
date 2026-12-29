import type { Vol } from '@nfewizard/types/nfe';

export function consolidarVolumes(volumes: Vol[]): Vol | undefined {
    if (volumes.length <= 1) return volumes[0];

    /** Volumes que não informam o campo são ignorados na comparação */
    const comum = (campo: 'esp' | 'marca' | 'nVol', varios: string) => {
        const valores = new Set(volumes.map(v => v[campo]).filter(Boolean));
        return valores.size > 1 ? varios : [...valores][0];
    };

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
        qVol: volumes.some(v => v.qVol != null) ? volumes.reduce((total, v) => total + Number(v.qVol ?? 0), 0) : undefined,
        esp: comum('esp', 'VARIAS'),
        marca: comum('marca', 'VARIAS'),
        nVol: comum('nVol', 'VARIOS'),
        pesoB: peso('pesoB'),
        pesoL: peso('pesoL'),
    };
}
