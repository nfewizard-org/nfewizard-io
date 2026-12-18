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
import path from 'path';
import { fileURLToPath } from 'url';


const baseDir = path.dirname(fileURLToPath(import.meta.url))
// From dist/ to package root, then to resources/schemas
const dir = path.join(baseDir, '../resources/schemas');

/**
 * Efetua a leitura do Schema
 */

interface SchemaProps {
  [key: string]: string | undefined;
}

/**
 * @param versaoNFSe - Versão do leiaute NFS-e ('1.01' ou '1.02'); padrão '1.02'
 */
export const getSchema = (metodo: string, versaoNFSe: string = '1.02') => {
  const pathSchemas = path.resolve(baseDir, dir);

  const schema: SchemaProps = {
    NFEStatusServico: `${pathSchemas}/consStatServ_v4.00.xsd`,
    NFEConsultaProtocolo: `${pathSchemas}/consSitNFe_v4.00.xsd`,
    RecepcaoEvento: `${pathSchemas}/envEvento_v1.00.xsd`,
    NFeDistribuicaoDFe: `${pathSchemas}/distDFeInt_v1.01.xsd`,
    NFEAutorizacao: `${pathSchemas}/enviNFe_v4.00.xsd`,
    NFeAutorizacao: `${pathSchemas}/enviNFe_v4.00.xsd`,
    NFEInutilizacao: `${pathSchemas}/inutNFe_v4.00.xsd`,
    NFERetAutorizacao: `${pathSchemas}/consReciNFe_v4.00.xsd`,
    NfeConsultaCadastro: `${pathSchemas}/consCad_v2.00.xsd`,
    CTeDistribuicaoDFe: `${pathSchemas}/cte/distDFeInt_v1.00.xsd`,
    // NFSe - Schemas da Nota Fiscal de Serviços Eletrônica
    NFSe_Autorizacao: `${pathSchemas}/nfse/DPS_v${versaoNFSe}.xsd`,
    NFSe_Consulta: `${pathSchemas}/nfse/NFSe_v${versaoNFSe}.xsd`,
    NFSe_Distribuicao: `${pathSchemas}/nfse/NFSe_v${versaoNFSe}.xsd`,
    NFSe_Eventos: `${pathSchemas}/nfse/pedRegEvento_v${versaoNFSe}.xsd`,
    NFSe_ParametrosMunicipais: undefined, // API REST - não usa XML schema
    // DCE - Declaração de Conteúdo eletrônica
    DCEAutorizacao: `${pathSchemas}/dce/dce/dce_v1.00.xsd`,
    DCEAutorizacaoZip: `${pathSchemas}/dce/dce/dce_v1.00.xsd`,
    DCEStatusServico: `${pathSchemas}/dce/consulta/consStatServDCe_v1.00.xsd`,
    DCEConsultaProtocolo: `${pathSchemas}/dce/consulta/consSitDCe_v1.00.xsd`,
    DCERecepcaoEvento: `${pathSchemas}/dce/evento/eventoDCe_v1.00.xsd`,
    DCECancelamento: `${pathSchemas}/dce/evento/eventoDCe_v1.00.xsd`,
    DCEDistribuicao: `${pathSchemas}/dce/distribuicao/distDCe_v1.00.xsd`,
    DCEDistribuicaoAut: `${pathSchemas}/dce/distribuicao/distDCeAut_v1.00.xsd`,
    // MDFe - Manifesto Eletrônico de Documentos Fiscais (PL_MDFe 3.00b)
    // `MDFeAutorizacao` (serviço) não tem schema: o corpo trafega em GZip/Base64. O XML é validado antes da compactação com `MDFeAutorizacaoXml`.
    MDFeAutorizacaoXml: `${pathSchemas}/mdfe/mdfe_v3.00.xsd`,
    MDFeStatusServico: `${pathSchemas}/mdfe/consStatServMDFe_v3.00.xsd`,
    MDFeConsultaProtocolo: `${pathSchemas}/mdfe/consSitMDFe_v3.00.xsd`,
    MDFeConsultaNaoEncerrados: `${pathSchemas}/mdfe/consMDFeNaoEnc_v3.00.xsd`,
    MDFeRecepcaoEvento: `${pathSchemas}/mdfe/eventoMDFe_v3.00.xsd`,
    MDFeDistribuicaoDFe: `${pathSchemas}/mdfe/distribuicao/distDFeInt_v1.00.xsd`,
    // Schemas dos modais (o `infModal` do MDF-e usa xs:any e só é validado à parte)
    MDFeModalRodoviario: `${pathSchemas}/mdfe/mdfeModalRodoviario_v3.00.xsd`,
    MDFeModalAereo: `${pathSchemas}/mdfe/mdfeModalAereo_v3.00.xsd`,
    MDFeModalAquaviario: `${pathSchemas}/mdfe/mdfeModalAquaviario_v3.00.xsd`,
    MDFeModalFerroviario: `${pathSchemas}/mdfe/mdfeModalFerroviario_v3.00.xsd`,
    // Parte específica dos eventos (`detEvento` usa xs:any e só é validado à parte), por tpEvento
    MDFeEvento_110111: `${pathSchemas}/mdfe/evCancMDFe_v3.00.xsd`,
    MDFeEvento_110112: `${pathSchemas}/mdfe/evEncMDFe_v3.00.xsd`,
    MDFeEvento_110114: `${pathSchemas}/mdfe/evIncCondutorMDFe_v3.00.xsd`,
    MDFeEvento_110115: `${pathSchemas}/mdfe/evInclusaoDFeMDFe_v3.00.xsd`,
    MDFeEvento_110116: `${pathSchemas}/mdfe/evPagtoOperMDFe_v3.00.xsd`,
    MDFeEvento_110117: `${pathSchemas}/mdfe/evConfirmaServMDFe_v3.00.xsd`,
    MDFeEvento_110118: `${pathSchemas}/mdfe/evAlteracaoPagtoServMDFe_v3.00.xsd`,
  }

  try {
    return {
      basePath: pathSchemas,
      schemaPath: schema[metodo]
    }
  } catch (error: any) {
    throw new Error(error.message);
  }
}