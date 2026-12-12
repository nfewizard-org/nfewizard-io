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

import { MDFEAutorizacaoServiceImpl } from '@nfewizard/types/shared';

class MDFEAutorizacao implements MDFEAutorizacaoServiceImpl {
    private service: MDFEAutorizacaoServiceImpl;
    constructor(service: MDFEAutorizacaoServiceImpl) {
        this.service = service;
    }

    async Exec(...args: any[]): Promise<any> {
        return await this.service.Exec(...args);
    }

    async ExecTransmitirContingencia(...args: any[]): Promise<any> {
        if (!this.service.ExecTransmitirContingencia) {
            throw new Error('O serviço de autorização não implementa a transmissão de contingência.');
        }
        return await this.service.ExecTransmitirContingencia(...args);
    }
}

export { MDFEAutorizacao };
