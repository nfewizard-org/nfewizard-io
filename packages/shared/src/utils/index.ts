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
 * NFeWizard - Utilities
 * @module @nfewizard/shared/utils
 * @license GPL-3.0-or-later
 */

export { Utility } from './Utility.js';
export { XmlParser } from './XmlParser.js';
export { ValidaCPFCNPJ } from './ValidaCPFCNPJ.js';
export { getCodIBGE } from './getCodIBGE.js';
export { getDesTipoPag } from './getDesTipoPag.js';
export { mountICMS, mountPIS, mountCOFINS } from './NFEImposto.js';
export { ordenarCamposSimplesNacional, ordenarCamposRtcV160 } from './ordenarCamposSimplesNacional.js';
export { ordenarIde } from './ordenarIde.js';
export { NFE_SchemaValidate } from './validateSchema.js';
export { resolverVersaoLeiauteNFSe } from './versaoLeiauteNFSe.js';
export type { VersaoLeiauteNFSe } from './versaoLeiauteNFSe.js';
export type {
    SchemaValidator,
    SchemaValidateMethod,
    NFESchemaValidateOptions,
    SchemaValidationIssue,
    SchemaValidationResult,
} from './validateSchema.js';
export { formatarGrupoPgtoVinc, formatarDetEventoVinculacaoPagamento } from './vinculacaoPagamento.js';
export { formatarDetEventoApropriacaoCreditoCBS } from './eventosRtc.js';
