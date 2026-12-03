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
 * Extração dos valores da Reforma Tributária (IBS / CBS / IS) para impressão do DANFE
 * conforme a NT 2026.010 v1.00. Nenhum valor é inferido: o que não existe no XML volta `undefined`.
 */

type Val = string | number | undefined;

export interface ItemRtc {
    cClassTrib?: string;
    /** Base de cálculo IBS/CBS (UB16) */
    vBC?: Val;
    /** Alíquota IBS UF: pAliqEfet (UB28) se houver gRed, senão pIBSUF (UB18) */
    pIBSUF?: Val;
    vIBSUF?: Val;
    /** Alíquota IBS Município: pAliqEfet (UB47) se houver gRed, senão pIBSMun (UB37) */
    pIBSMun?: Val;
    vIBSMun?: Val;
    /** Alíquota CBS: pAliqEfet (UB66) se houver gRed, senão pCBS (UB56) */
    pCBS?: Val;
    vCBS?: Val;
    vBCIS?: Val;
    pIS?: Val;
    vIS?: Val;
    temIBSCBS: boolean;
    temIS: boolean;
}

const isPresent = (v: unknown): boolean => v !== undefined && v !== null && String(v).trim() !== '';

/**
 * NT 2026.010 §4.3: com gRed (redução de alíquota ou compra governamental) imprime-se pAliqEfet;
 * sem gRed, a alíquota vigente.
 */
export function aliquotaRtc(grupo: any, nomeAliquota: 'pIBSUF' | 'pIBSMun' | 'pCBS'): Val {
    if (!grupo) return undefined;
    if (grupo.gRed && isPresent(grupo.gRed.pAliqEfet)) {
        return grupo.gRed.pAliqEfet;
    }
    return grupo[nomeAliquota];
}

export function getItemRtc(imposto: any): ItemRtc {
    const ibscbs = imposto?.IBSCBS;
    const is = imposto?.IS;
    const g = ibscbs?.gIBSCBS;

    const gIBSUF = g?.gIBSUF;
    const gIBSMun = g?.gIBSMun;
    const gCBS = g?.gCBS;

    return {
        cClassTrib: ibscbs?.cClassTrib,
        vBC: g?.vBC,
        pIBSUF: aliquotaRtc(gIBSUF, 'pIBSUF'),
        vIBSUF: gIBSUF?.vIBSUF,
        pIBSMun: aliquotaRtc(gIBSMun, 'pIBSMun'),
        vIBSMun: gIBSMun?.vIBSMun,
        pCBS: aliquotaRtc(gCBS, 'pCBS'),
        vCBS: gCBS?.vCBS,
        vBCIS: is?.vBCIS,
        pIS: is?.pIS,
        vIS: is?.vIS,
        temIBSCBS: !!ibscbs,
        temIS: !!is,
    };
}

export interface CampoTotalRtc {
    rotulo: string;
    valor: Val;
}

export interface TotaisRtc {
    /** Linha 1: CBS, IBS UF, IBS Município, IS */
    principais: CampoTotalRtc[];
    /** Linha 2 (condicionada): monofásicos, só quando existirem no XML */
    monofasicos: CampoTotalRtc[];
}

/**
 * Totais do bloco "TOTAL DO IBS / CBS / IS" (NT §4.1). Retorna `null` quando o XML não traz nenhum total RTC.
 */
export function getTotaisRtc(total: any): TotaisRtc | null {
    const t = total?.IBSCBSTot;
    const isTot = total?.ISTot;
    if (!t && !isTot) return null;

    const principais: CampoTotalRtc[] = [
        { rotulo: 'VALOR DA CBS', valor: t?.gCBS?.vCBS },
        { rotulo: 'VALOR DO IBS UF', valor: t?.gIBS?.gIBSUF?.vIBSUF },
        { rotulo: 'VALOR DO IBS MUNICÍPIO', valor: t?.gIBS?.gIBSMun?.vIBSMun },
        { rotulo: 'VALOR DO IMPOSTO SELETIVO', valor: isTot?.vIS },
    ];

    const mono = t?.gMono;
    const monofasicos: CampoTotalRtc[] = [];
    if (mono) {
        const candidatos: CampoTotalRtc[] = [
            { rotulo: 'VALOR DO IBS MONOFÁSICO', valor: mono.vIBSMono },
            { rotulo: 'VALOR DA CBS MONOFÁSICA', valor: mono.vCBSMono },
            { rotulo: 'VALOR DO IBS MONOFÁSICO POR RETENÇÃO', valor: mono.vIBSMonoReten },
            { rotulo: 'VALOR DA CBS MONOFÁSICA POR RETENÇÃO', valor: mono.vCBSMonoReten },
        ];
        // W58/W59 vêm com o grupo de monofasia; W59a/W59b só com retenção
        monofasicos.push(...candidatos.filter((c) => isPresent(c.valor)));
    }

    return { principais, monofasicos };
}

/** Há dados RTC no documento? Define se o leiaute DANFE RTC (NT 2026.010) é usado. */
export function documentoTemRtc(det: any, total: any): boolean {
    const itens = Array.isArray(det) ? det : det ? [det] : [];
    const nosItens = itens.some((d) => d?.imposto?.IBSCBS || d?.imposto?.IS);
    return nosItens || getTotaisRtc(total) !== null;
}

const naoZero = (v: unknown): boolean => isPresent(v) && Number(String(v).replace(',', '.')) !== 0;

/**
 * Linhas facultativas do quadro "Total do ICMS / IPI" (NT 2026.010 §4.4). A linha só é impressa quando algum dos
 * campos dela existe no XML com valor diferente de zero; nada é inferido.
 */
export function getLinhasIcmsOpcionais(total: any): CampoTotalRtc[][] {
    const t = total?.ICMSTot;
    if (!t) return [];
    const linhas: CampoTotalRtc[][] = [
        [
            { rotulo: 'VALOR DO FCP', valor: t.vFCP },
            { rotulo: 'VALOR DO FCP RETIDO POR ST', valor: t.vFCPST },
            { rotulo: 'VALOR DO DIFAL NA UF DE DESTINO', valor: t.vICMSUFDest },
            { rotulo: 'VALOR DO FCP NA UF DE DESTINO', valor: t.vFCPUFDest },
        ],
        [
            { rotulo: 'BC DO ICMS MONOFÁSICO', valor: t.qBCMono },
            { rotulo: 'VALOR DO ICMS MONOFÁSICO', valor: t.vICMSMono },
            { rotulo: 'BC DO ICMS MONOFÁSICO POR RETENÇÃO', valor: t.qBCMonoReten },
            { rotulo: 'VALOR DO ICMS MONOFÁSICO POR RETENÇÃO', valor: t.vICMSMonoReten },
        ],
    ];
    return linhas.filter((linha) => linha.some((c) => naoZero(c.valor)));
}

/** Quadro "Cálculo do ISSQN" (NT §4.4): só quando o XML traz ISSQNtot. */
export function getIssqn(total: any, emit: any): CampoTotalRtc[] | null {
    const q = total?.ISSQNtot;
    if (!q) return null;
    return [
        { rotulo: 'INSCRIÇÃO MUNICIPAL', valor: emit?.IM },
        { rotulo: 'VALOR TOTAL DOS SERVIÇOS', valor: q.vServ },
        { rotulo: 'BASE DE CÁLCULO DO ISSQN', valor: q.vBC },
        { rotulo: 'VALOR TOTAL DO ISSQN', valor: q.vISS },
    ];
}

export { isPresent as valorPresente };
