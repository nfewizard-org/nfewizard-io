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

import { AxiosInstance } from 'axios';
import { Environment, Utility, XmlBuilder } from '@nfewizard/shared';
import { GerarConsultaImpl, SaveFilesImpl } from '@nfewizard/types/shared';
import { MDFERecepcaoEventoService } from './MDFERecepcaoEventoService.js';

/** Evento de Cancelamento (110111). Autor: emitente. Prazo: 24 horas da autorização (168 h no Regime Especial NFF), salvo liberação do Fisco; não cancela MDF-e encerrado ou com circulação registrada. */
export class MDFECancelamentoService extends MDFERecepcaoEventoService {
    protected tpEventoFixo = '110111';

    constructor(environment: Environment, utility: Utility, xmlBuilder: XmlBuilder, axios: AxiosInstance, saveFiles: SaveFilesImpl, gerarConsulta: GerarConsultaImpl) {
        super(environment, utility, xmlBuilder, axios, saveFiles, gerarConsulta);
    }
}

export default MDFECancelamentoService;
