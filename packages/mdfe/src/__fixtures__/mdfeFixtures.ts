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


import { XmlBuilder, Utility } from '@nfewizard/shared';

/** Assinatura fictícia, estruturalmente válida para o XSD (xmldsig), para testes sem certificado. */
const SIGNATURE = (uri: string) =>
    `<Signature xmlns="http://www.w3.org/2000/09/xmldsig#"><SignedInfo>` +
    `<CanonicalizationMethod Algorithm="http://www.w3.org/TR/2001/REC-xml-c14n-20010315"/>` +
    `<SignatureMethod Algorithm="http://www.w3.org/2000/09/xmldsig#rsa-sha1"/>` +
    `<Reference URI="#${uri}"><Transforms>` +
    `<Transform Algorithm="http://www.w3.org/2000/09/xmldsig#enveloped-signature"/>` +
    `<Transform Algorithm="http://www.w3.org/TR/2001/REC-xml-c14n-20010315"/></Transforms>` +
    `<DigestMethod Algorithm="http://www.w3.org/2000/09/xmldsig#sha1"/><DigestValue>AAAAAAAAAAAAAAAAAAAAAAAAAAA=</DigestValue></Reference></SignedInfo>` +
    `<SignatureValue>AAAA</SignatureValue><KeyInfo><X509Data><X509Certificate>AAAA</X509Certificate></X509Data></KeyInfo></Signature>`;

export function assinaturaFalsa(xml: string, tag: string): string {
    const m = xml.match(new RegExp(`<${tag}[^>]*\\sId="([^"]+)"`));
    const raiz = xml.match(/<\/(MDFe|eventoMDFe)>\s*$/);
    if (!m || !raiz) throw new Error(`Tag ${tag} não encontrada para assinar`);
    return xml.replace(new RegExp(`</${raiz[1]}>\\s*$`), `${SIGNATURE(m[1])}</${raiz[1]}>`);
}

export function criarEnvironmentFalso(opts: { ambiente?: 1 | 2; UF?: string; validador?: string } = {}) {
    const config: any = {
        dfe: { UF: opts.UF ?? 'PR' },
        nfe: { ambiente: opts.ambiente ?? 2, versaoDF: '4.00' },
        lib: { useForSchemaValidation: opts.validador ?? 'validateSchemaJsBased' },
    };
    return {
        config,
        getConfig: () => config,
        getCertKey: () => KEY_PEM,
        getCert: () => '',
    } as any;
}

export function criarDependencias(opts: { ambiente?: 1 | 2; UF?: string } = {}) {
    const environment = criarEnvironmentFalso(opts);
    const utility = new Utility(environment);
    const real = new XmlBuilder(environment);
    const xmlBuilder: any = {
        gerarXml: real.gerarXml.bind(real),
        buildSoapEnvelope: real.buildSoapEnvelope.bind(real),
        assinarXML: (xml: string, tag: string) => assinaturaFalsa(xml, tag),
    };
    return { environment, utility, xmlBuilder };
}

import { generateKeyPairSync } from 'crypto';
const pair = generateKeyPairSync('rsa', { modulusLength: 1024 });
export const KEY_PEM = pair.privateKey.export({ type: 'pkcs1', format: 'pem' }).toString();
export const PUBLIC_PEM = pair.publicKey.export({ type: 'spki', format: 'pem' }).toString();

export const CNPJ_EMITENTE = '11222333000181';
export const CHAVE_NFE = '41241011222333000181550010000000011123456780';

/** MDF-e rodoviário mínimo e válido para o leiaute 3.00. Os campos são informados fora da ordem do schema de propósito. */
export function mdfeRodoviario(): any {
    return {
        MDFe: {
            infMDFe: {
                tot: { vCarga: '1500.00', cUnid: '01', qCarga: '500.0000' },
                infDoc: {
                    infMunDescarga: [{
                        xMunDescarga: 'CURITIBA',
                        cMunDescarga: '4106902',
                        infNFe: [{ chNFe: CHAVE_NFE }],
                    }],
                },
                infModal: {
                    rodo: {
                        veicTracao: {
                            placa: 'ABC1D23',
                            tara: '8000',
                            condutor: [{ xNome: 'JOAO DA SILVA', CPF: '12345678909' }],
                            tpRod: '01',
                            tpCar: '02',
                            UF: 'PR',
                        },
                        infANTT: { RNTRC: '12345678' },
                    },
                },
                emit: {
                    xNome: 'TRANSPORTADORA TESTE LTDA',
                    CNPJ: CNPJ_EMITENTE,
                    IE: '1234567890',
                    enderEmit: {
                        xLgr: 'RUA TESTE', nro: '100', xBairro: 'CENTRO',
                        cMun: '4106902', xMun: 'CURITIBA', CEP: '80000000', UF: 'PR',
                    },
                },
                ide: {
                    cUF: 41, tpAmb: 2, tpEmit: 1, tpTransp: 1, serie: 1, nMDF: 1, cMDF: '12345678',
                    modal: 1, dhEmi: '2024-10-15T10:00:00-03:00', tpEmis: 1, procEmi: 0, verProc: '1.0.0',
                    UFIni: 'PR', UFFim: 'SP',
                    infMunCarrega: [{ cMunCarrega: '4106902', xMunCarrega: 'CURITIBA' }],
                },
            },
        },
    };
}
