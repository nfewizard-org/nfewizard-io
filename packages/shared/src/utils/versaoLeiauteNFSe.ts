export type VersaoLeiauteNFSe = '1.01' | '1.02';

/**
 * Versão do leiaute da NFS-e (DPS e pedRegEvento). Sem '1.01' ou '1.02' explícito, usa o leiaute
 * que o ambiente atende na base de sempre (/SefinNacional): 1.01 na produção e 1.02 na produção
 * restrita. Na produção, o 1.02 fica em outra base (/v2) e por isso é opcional.
 */
export function resolverVersaoLeiauteNFSe(versao: unknown, ambiente: unknown): VersaoLeiauteNFSe {
    if (versao === '1.01' || versao === '1.02') return versao;
    return Number(ambiente) === 1 ? '1.01' : '1.02';
}
