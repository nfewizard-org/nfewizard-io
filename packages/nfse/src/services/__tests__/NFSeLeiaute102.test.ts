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
import { NFE_SchemaValidate, XmlBuilder } from '@nfewizard/shared';
import { LayoutDPS, TipoEventoNFSe } from '@nfewizard/types';

const NFSeAutorizacaoService = require('../NFSeAutorizacao/NFSeAutorizacaoService').default;
const NFSeEventosService = require('../NFSeEventos/NFSeEventosService').default;

/**
 * Gera os XMLs com o XmlBuilder real (sem assinatura: ds:Signature é opcional no
 * XSD) e valida contra o XSD oficial 1.02 em shared/resources. Nada de rede.
 */
const buildEnvironment = (versao?: string) => ({
    getConfig: () => ({
        dfe: {},
        nfse: { ambiente: 2, versao },
    }),
});

const buildService = (Service: any, versao?: string) => {
    const environment = buildEnvironment(versao) as any;
    const xmlBuilder = new XmlBuilder(environment);
    // A assinatura depende do certificado; o XSD aceita o documento sem ela.
    jest.spyOn(xmlBuilder, 'assinarXML').mockImplementation((xml: string) => xml);
    return new Service(environment, {} as any, xmlBuilder, {} as any, {} as any, {} as any);
};

// DPS de Simples Nacional ME/EPP, igual à autorizada na produção restrita em 18/12/2026 (dados fictícios)
const dpsSimplesNacional = (): LayoutDPS => ({
    infDps: {
        tpAmb: 2,
        dhEmi: '2026-12-18T13:20:24-03:00',
        verAplic: 'nfewizard-test',
        serie: '900',
        nDPS: '797610824',
        dCompet: '2026-12-18',
        tpEmit: 1,
        cLocEmi: '3135100',
        prest: {
            CNPJ: '11222333000181',
            regTrib: { opSimpNac: 3, regApTribSN: 1, regEspTrib: 0 },
        },
        toma: {
            CNPJ: '11222333000181',
            xNome: 'NOTA FISCAL EMITIDA EM AMBIENTE DE HOMOLOGACAO - SEM VALOR FISCAL',
        },
        serv: {
            locPrest: { cLocPrestacao: '3135100' },
            cServ: { cTribNac: '010601', xDescServ: 'TESTE', cNBS: '115021000' },
        },
        valores: {
            vServPrest: { vServ: 1 },
            trib: {
                tribMun: { tribISSQN: 1, tpRetISSQN: 1 },
                totTrib: { pTotTribSN: '6.00' },
            },
        },
    },
});

const validar = async (xml: string, metodo: 'NFSe_Autorizacao' | 'NFSe_Eventos') => {
    const resultado = await NFE_SchemaValidate(xml, metodo).catch((erro) => erro);
    expect(resultado.report).toContain('XML válido.');
    expect(resultado.schema).toMatch(/_v1\.02\.xsd$/);
};

describe('NFS-e leiaute 1.02 (NT SE/CGNFS-e 009) contra o XSD oficial', () => {
    it('DPS do Simples Nacional: versao 1.02, finNFSe e indDest no infDPS e xDescServ no fim do cServ', async () => {
        const xml: string = buildService(NFSeAutorizacaoService).gerarXmlDPS(dpsSimplesNacional());

        expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
        expect(xml).toContain('<DPS versao="1.02" xmlns="http://www.sped.fazenda.gov.br/nfse">');
        expect(xml).toContain('<tpEmit>1</tpEmit><finNFSe>0</finNFSe><cLocEmi>');
        expect(xml).toContain('</toma><indDest>0</indDest><serv>');
        expect(xml).toContain('<cTribNac>010601</cTribNac><cNBS>115021000</cNBS><xDescServ>TESTE</xDescServ>');
        await validar(xml, 'NFSe_Autorizacao');
    });

    it('DPS com IBSCBS: CST/cClassTrib em trib, dest no infDPS e vAjusteBC no lugar de vDedRed', async () => {
        const dps = dpsSimplesNacional() as any;
        dps.infDps.IBSCBS = {
            // finNFSe/indDest/dest no lugar antigo (1.01) continuam aceitos e vão para o infDPS
            finNFSe: 0,
            indDest: 1,
            dest: { CPF: '12345678909', xNome: 'DESTINATARIO TESTE' },
            cIndOp: '100301',
            valores: {
                trib: {
                    gIBSCBS: {
                        cClassTrib: '000001',
                        gTribRegular: { cClassTribReg: '200002' },
                    },
                },
            },
        };
        dps.infDps.valores.vAjusteBC = {
            documentos: {
                docAjusteBC: [{
                    docOutro: { nDoc: '123', xDoc: 'Recibo de terceiro' },
                    // TSDec15V2 exige 2 casas quando há decimais
                    vAjusteAplic: '0.50',
                    vTotDoc: '0.50',
                    tpAjusteBC: '99',
                    xTpAjusteBC: 'Outros',
                }],
            },
            vAjusteBCISSQN: 0,
        };

        const xml: string = buildService(NFSeAutorizacaoService).gerarXmlDPS(dps);

        expect(xml).toContain('</toma><indDest>1</indDest><dest><CPF>12345678909</CPF>');
        expect(xml).toContain('<IBSCBS><cIndOp>100301</cIndOp><valores><trib><CST>000</CST><cClassTrib>000001</cClassTrib><gIBSCBS><gTribRegular><CSTReg>200</CSTReg>');
        expect(xml).toContain('<vAjusteBC><vAjusteBCISSQN>0</vAjusteBCISSQN><documentos><docAjusteBC><tpAjusteBC>99</tpAjusteBC><xTpAjusteBC>Outros</xTpAjusteBC><vTotDoc>');
        await validar(xml, 'NFSe_Autorizacao');
    });

    it('recusa no 1.02 os grupos que a NT 009 removeu (vDedRed e gReeRepRes)', () => {
        const service = buildService(NFSeAutorizacaoService);
        const comVDedRed = dpsSimplesNacional() as any;
        comVDedRed.infDps.valores.vDedRed = { vDR: 1 };
        expect(() => service.gerarXmlDPS(comVDedRed)).toThrow('valores.vDedRed não existe no leiaute 1.02');

        const comGReeRepRes = dpsSimplesNacional() as any;
        comGReeRepRes.infDps.IBSCBS = {
            cIndOp: '100301',
            valores: { gReeRepRes: { documentos: [] }, trib: { gIBSCBS: { cClassTrib: '000001' } } },
        };
        expect(() => service.gerarXmlDPS(comGReeRepRes)).toThrow('IBSCBS.valores.gReeRepRes não existe no leiaute 1.02');
    });

    it('pedRegEvento de cancelamento (e101101) na versão 1.02', async () => {
        const chave = '31351002211222333000181000000000000126120000000001';
        const xml: string = buildService(NFSeEventosService).gerarXmlPedRegEvento({
            infPedReg: {
                tpAmb: 2,
                verAplic: 'nfewizard-test',
                dhEvento: '2026-12-18T13:30:00-03:00',
                CNPJAutor: '11222333000181',
                chNFSe: chave,
                e101101: { xDesc: 'Cancelamento de NFS-e', cMotivo: 1, xMotivo: 'Teste de cancelamento em homologacao' },
            },
        } as any, chave, TipoEventoNFSe.CANCELAMENTO, 1);

        expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
        expect(xml).toContain('<pedRegEvento versao="1.02" xmlns="http://www.sped.fazenda.gov.br/nfse">');
        await validar(xml, 'NFSe_Eventos');
    });

    it('Id do pedRegEvento 1.02 leva a chave completa, inclusive com letras', async () => {
        const chave = '3135100221122233300018100000000000012612000000A1B1';
        const pedido = (versao?: string) => buildService(NFSeEventosService, versao).gerarXmlPedRegEvento({
            infPedReg: {
                tpAmb: 2,
                verAplic: 'nfewizard-test',
                dhEvento: '2026-12-18T13:30:00-03:00',
                CNPJAutor: '11222333000181',
                chNFSe: chave,
                e101101: { xDesc: 'Cancelamento de NFS-e', cMotivo: 1, xMotivo: 'Teste de cancelamento em homologacao' },
            },
        } as any, chave, TipoEventoNFSe.CANCELAMENTO, 1);

        expect(pedido()).toContain(`Id="PRE${chave}101101"`);
        await validar(pedido(), 'NFSe_Eventos');
        // O 1.01 mantém a composição usada até aqui
        expect(pedido('1.01')).toMatch(/Id="PRE\d{47}101101001"/);
    });

    it('Id da DPS preserva o CNPJ alfanumérico do prestador', async () => {
        const dps = dpsSimplesNacional() as any;
        dps.infDps.prest.CNPJ = '12ABC34501DE35';
        const xml: string = buildService(NFSeAutorizacaoService).gerarXmlDPS(dps);

        expect(xml).toContain('Id="DPS3135100212ABC34501DE3500900000000797610824"');
        await validar(xml, 'NFSe_Autorizacao');
    });

    it("mantém o leiaute 1.01 quando nfse.versao = '1.01'", async () => {
        const xml: string = buildService(NFSeAutorizacaoService, '1.01').gerarXmlDPS(dpsSimplesNacional());

        expect(xml).toContain('<DPS versao="1.01"');
        expect(xml).not.toContain('<finNFSe>');
        expect(xml).not.toContain('<indDest>');
        expect(xml).toContain('<cTribNac>010601</cTribNac><xDescServ>TESTE</xDescServ><cNBS>115021000</cNBS>');

        // Só a escolha do XSD: o TSSerieDPS do XSD 1.01 usa ^...$, que o libxml lê como literal e recusa qualquer série
        const resultado = await NFE_SchemaValidate(xml, 'NFSe_Autorizacao').catch((erro) => erro);
        expect(resultado.schema).toBe('DPS_v1.01.xsd');
    });
});
