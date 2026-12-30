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
import { NFERecepcaoEventoServiceImpl } from '@nfewizard/types/shared';

export class NFEApresentacaoDesembaracoAreaIncentivada implements NFERecepcaoEventoServiceImpl {
    nfeApresentacaoDesembaracoAreaIncentivadaService: NFERecepcaoEventoServiceImpl;
    constructor(nfeApresentacaoDesembaracoAreaIncentivadaService: NFERecepcaoEventoServiceImpl) {
        this.nfeApresentacaoDesembaracoAreaIncentivadaService = nfeApresentacaoDesembaracoAreaIncentivadaService;
    }

    async Exec(data?: any): Promise<any> {
        return await this.nfeApresentacaoDesembaracoAreaIncentivadaService.Exec(data);
    }
}

export default NFEApresentacaoDesembaracoAreaIncentivada;
