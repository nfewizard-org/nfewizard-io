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

import pako from 'pako';
import xml2js from 'xml2js';
import { XmlParser, Utility, Environment, logger } from '@nfewizard/shared';
import { GenericObject } from '@nfewizard/types/shared';

/**
 * Tratamento do retorno da Distribuição DFe do MDF-e: descompacta cada `docZip` (GZip/Base64),
 * converte para JSON e grava os XML (`mdfeProc` e `procEventoMDFe`) conforme a configuração.
 */
class DistribuicaoHandler {
    environment: Environment;
    utility: Utility;
    metodo: string;
    constructor(environment: Environment, utility: Utility, metodo: string) {
        this.utility = utility;
        this.environment = environment;
        this.metodo = metodo;
    }

    protected salvaArquivos(XMLDistribuicaoInJson: GenericObject, XMLDistribuicao: string, fileName: string): void {
        const { pathXMLDistribuicao, baixarXMLDistribuicao, armazenarRetornoEmJSON } = this.environment.config.dfe;

        if (baixarXMLDistribuicao) {
            this.utility.salvaXML({
                data: XMLDistribuicao,
                fileName,
                metodo: this.metodo,
                path: pathXMLDistribuicao,
            });

            if (armazenarRetornoEmJSON) {
                this.utility.salvaJSON({
                    data: XMLDistribuicaoInJson,
                    fileName,
                    metodo: this.metodo,
                    path: pathXMLDistribuicao,
                });
            }
        }
    }

    deCompressDFeXML(loteDistDFeInt: string, metodo: string) {
        logger.info('Descomprimindo XML', { context: 'DistribuicaoHandler' });
        const json = new XmlParser();
        const files: string[] = [];
        const documentos: Array<{ nsu: string; schema: string; tipo: 'proc' | 'event'; chMDFe: string; xml: string; json: GenericObject }> = [];

        xml2js.parseString(loteDistDFeInt, (err, result) => {
            if (err) {
                throw new Error(`Erro ao descomprimir o XML: ${err}`);
            }

            const docZips = this.utility.findInObj(result, 'docZip');
            if (!Array.isArray(docZips)) return;

            docZips.forEach((docZip: any, index: number) => {
                const xmlString = this.decodeDocZip(docZip);
                const parsedResult = this.parseXml(xmlString);
                if (!parsedResult) return;

                const chMDFe = this.getChMDFe(parsedResult);
                const tipo = this.getTipo(parsedResult);
                const nsu = this.getDocNsu(docZip, index);
                const tpEvento = tipo === 'event' ? this.utility.findInObj(parsedResult, 'tpEvento') : '';
                const fileName = this.buildFileName(chMDFe, tipo, nsu, tpEvento);

                const cleanedXml = this.removeSignatureTag(xmlString);
                const xmlDistribuicaoInJson = json.convertXmlToJson(cleanedXml, `${metodo}_${tipo}`, nsu);
                this.salvaArquivos(xmlDistribuicaoInJson, xmlString, fileName);

                files.push(fileName);
                documentos.push({ nsu, schema: String(docZip?.$?.schema ?? ''), tipo, chMDFe, xml: xmlString, json: xmlDistribuicaoInJson });
            });
        });
        return { files, documentos };
    }

    private getDocNsu(docZip: any, index: number): string {
        const nsu = (docZip?.$?.NSU ?? '').toString().trim();
        return nsu || `idx-${index}`;
    }

    private sanitizeFileNamePart(value: any): string {
        const normalizedValue = (value ?? '').toString().trim();
        return normalizedValue ? normalizedValue.replace(/[^a-zA-Z0-9_.-]/g, '_') : '';
    }

    private buildFileName(chMDFe: string, tipo: string, nsu: string, tpEvento: string): string {
        const safeCh = this.sanitizeFileNamePart(chMDFe) || 'sem-chave';
        const safeNsu = this.sanitizeFileNamePart(nsu) || 'sem-nsu';

        if (tipo === 'event') {
            const safeTpEvento = this.sanitizeFileNamePart(tpEvento) || 'sem-tpevento';
            return `${safeCh}-event-${safeTpEvento}-${safeNsu}`;
        }
        return `${safeCh}-proc-${safeNsu}`;
    }

    decodeDocZip(docZip: any): string {
        logger.info('Decodificando DocZip', { context: 'DistribuicaoHandler' });
        const base64String = typeof docZip === 'string' ? docZip : docZip['_'];
        const binaryString = atob(base64String);
        const bytes = new Uint8Array(binaryString.length);
        for (let i = 0; i < binaryString.length; i++) {
            bytes[i] = binaryString.charCodeAt(i);
        }
        return new TextDecoder('utf-8').decode(pako.inflate(bytes));
    }

    removeSignatureTag(xmlString: string) {
        return xmlString.replace(/<Signature.*?<\/Signature>/gs, '');
    }

    parseXml(xmlString: string) {
        let parsedResult: GenericObject | null = null;
        xml2js.parseString(xmlString, (err, result) => {
            parsedResult = err ? null : result;
        });
        return parsedResult as GenericObject | null;
    }

    getChMDFe(parsedResult: GenericObject): string {
        const ch = this.utility.findInObj(parsedResult, 'chMDFe');
        const valor = Array.isArray(ch) ? ch[0] : ch;
        if (valor) return String(valor);
        const id = this.utility.findInObj(parsedResult, 'infMDFe')?.[0]?.$?.Id;
        return typeof id === 'string' ? id.replace(/^MDFe/, '') : '';
    }

    getTipo(parsedResult: GenericObject): 'proc' | 'event' {
        return parsedResult['procEventoMDFe'] ? 'event' : 'proc';
    }
}

export { DistribuicaoHandler };
