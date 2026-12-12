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

import type {
    MDFeEvCancelamento, MDFeEvEncerramento, MDFeEvIncCondutor, MDFeEvInclusaoDFe,
    MDFeEvPagtoOperacao, MDFeEvConfirmaServico, MDFeEvAlteracaoPagto,
} from './MDFeEventosLayout.js';

/** Torna `descEvento` opcional: a lib preenche o texto oficial do evento. */
type SemDescEvento<T> = Omit<T, 'descEvento'> & { descEvento?: string };

/**
 * Campos comuns a todos os eventos do MDF-e (`eventoMDFe/infEvento`).
 * O MDF-e registra **um evento por chamada**; quando `evento` é um array, cada item é transmitido
 * em uma chamada separada e sequencial.
 */
export interface EventoMDFeBase {
    /** Chave de acesso (44 posições) do MDF-e vinculado ao evento. */
    chMDFe: string;
    /** CNPJ do autor. Se CNPJ e CPF forem omitidos, usa o CNPJ (ou CPF, em série 920-969) do emitente da chave. */
    CNPJ?: string;
    /** CPF do autor do evento. */
    CPF?: string;
    /** Código do órgão de recepção do evento (tabela IBGE estendida). Padrão: código da UF da chave de acesso. */
    cOrgao?: number;
    /** Data/hora do evento (AAAA-MM-DDTHH:MM:SS±TZD). Padrão: agora. */
    dhEvento?: string;
    /** Sequencial do evento para o mesmo tipo (padrão 1). */
    nSeqEvento?: number;
    /** Versão do leiaute do evento (padrão "3.00"). */
    versaoEvento?: string;
    /** Pedido de registro de evento da Nota Fiscal Fácil (`infSolicNFF`) — somente para tpEmis=3. */
    infSolicNFF?: { xSolic: string };
}

export interface EventoMDFeCancelamento extends EventoMDFeBase {
    tpEvento: '110111';
    detEvento: SemDescEvento<MDFeEvCancelamento>;
}
export interface EventoMDFeEncerramento extends EventoMDFeBase {
    tpEvento: '110112';
    detEvento: SemDescEvento<MDFeEvEncerramento>;
}
export interface EventoMDFeInclusaoCondutor extends EventoMDFeBase {
    tpEvento: '110114';
    detEvento: SemDescEvento<MDFeEvIncCondutor>;
}
export interface EventoMDFeInclusaoDFe extends EventoMDFeBase {
    tpEvento: '110115';
    detEvento: SemDescEvento<MDFeEvInclusaoDFe>;
}
export interface EventoMDFePagamentoOperacao extends EventoMDFeBase {
    tpEvento: '110116';
    detEvento: SemDescEvento<MDFeEvPagtoOperacao>;
}
export interface EventoMDFeConfirmacaoServico extends EventoMDFeBase {
    tpEvento: '110117';
    detEvento: SemDescEvento<MDFeEvConfirmaServico>;
}
export interface EventoMDFeAlteracaoPagamento extends EventoMDFeBase {
    tpEvento: '110118';
    detEvento: SemDescEvento<MDFeEvAlteracaoPagto>;
}

export type TipoEventoMDFe =
    | EventoMDFeCancelamento
    | EventoMDFeEncerramento
    | EventoMDFeInclusaoCondutor
    | EventoMDFeInclusaoDFe
    | EventoMDFePagamentoOperacao
    | EventoMDFeConfirmacaoServico
    | EventoMDFeAlteracaoPagamento;

/** Dados de um evento específico: `tpEvento` é opcional porque o método da lib já o define. */
export type DadosEventoMDFe<T extends TipoEventoMDFe> = Omit<T, 'tpEvento'> & { tpEvento?: T['tpEvento'] };

/** Payload dos métodos específicos (`MDFE_Cancelamento`, `MDFE_Encerramento`...). */
export interface EventoMDFePayload<T extends TipoEventoMDFe> {
    evento: DadosEventoMDFe<T> | DadosEventoMDFe<T>[];
}

/** Payload dos eventos: um ou mais eventos do mesmo tipo/serviço. */
export interface EventoMDFe<T extends TipoEventoMDFe = TipoEventoMDFe> {
    evento: T | T[];
}

export interface MDFeEventoResultado {
    /** `true` quando todos os eventos foram registrados (cStat 135, 136 ou 134). */
    success: boolean;
    xMotivos: Array<{ chMDFe?: string; tpEvento?: string | number; cStat?: string | number; xMotivo?: string }>;
    response: Array<{
        chMDFe?: string;
        tpEvento?: string | number;
        cStat?: string | number;
        xMotivo?: string;
        nProt?: string | number;
        /** XML do evento processado (`procEventoMDFe` = evento + retorno), pronto para armazenar quando homologado. */
        xmlProc?: string;
        response: any;
    }>;
}
