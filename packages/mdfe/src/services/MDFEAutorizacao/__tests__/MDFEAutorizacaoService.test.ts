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

import { MDFEAutorizacaoService } from '../MDFEAutorizacaoService';
import { criarDependencias, mdfeRodoviario, CNPJ_EMITENTE, PUBLIC_PEM } from '../../../__fixtures__/mdfeFixtures';
import { validarChaveMDFe } from '../../util/MDFeChaveAcesso';
import { createVerify } from 'crypto';

function criar(opts: { ambiente?: 1 | 2; UF?: string } = {}, gerarConsulta: any = {}, axios: any = {}) {
    const { environment, utility, xmlBuilder } = criarDependencias(opts);
    const service = new MDFEAutorizacaoService(environment, utility, xmlBuilder, axios, {} as any, gerarConsulta);
    return { service, environment, utility, xmlBuilder };
}

describe('MDFEAutorizacaoService - montagem do XML', () => {
    it('gera chave de acesso válida, cDV, cMDF e QR Code e um XML válido no schema oficial 3.00', async () => {
        const { service, utility } = criar();
        const entrada = mdfeRodoviario();
        const copia = JSON.parse(JSON.stringify(entrada));

        const montado = service.montar(entrada.MDFe);

        expect(validarChaveMDFe(montado.chMDFe)).toBeUndefined();
        // cUF + AAMM + CNPJ + mod + série + nMDF + tpEmis + cMDF
        expect(montado.chMDFe.substring(0, 43)).toBe(`412410${CNPJ_EMITENTE}58001000000001112345678`);
        expect(montado.MDFe.infMDFe.ide.cDV).toBe(montado.chMDFe.substring(43));
        expect(montado.MDFe.infMDFe.Id).toBe(`MDFe${montado.chMDFe}`);
        expect(montado.qrCodMDFe).toBe(`https://dfe-portal.svrs.rs.gov.br/mdfe/qrCode?chMDFe=${montado.chMDFe}&tpAmb=2`);
        expect(montado.xmlAssinado).toContain(`<infMDFe versao="3.00" Id="MDFe${montado.chMDFe}">`);
        expect(montado.xmlAssinado).toContain('<qrCodMDFe>');
        expect(montado.xmlAssinado).toContain('<infModal versaoModal="3.00"><rodo>');

        // o payload do consumidor não é alterado
        expect(entrada).toEqual(copia);

        await expect(utility.validateSchemaJsBased(montado.xmlAssinado, 'MDFeAutorizacaoXml')).resolves.toMatchObject({ success: true });
        await expect(utility.validateSchemaJsBased(montado.modalXml, montado.modalSchema)).resolves.toMatchObject({ success: true });
    });

    it('reposiciona os campos conforme a sequência do schema, mesmo informados fora de ordem', () => {
        const { service } = criar();
        const { xmlAssinado } = service.montar(mdfeRodoviario().MDFe);

        const posicao = (tag: string) => xmlAssinado.indexOf(`<${tag}`);
        expect(posicao('ide>')).toBeLessThan(posicao('emit>'));
        expect(posicao('emit>')).toBeLessThan(posicao('infModal'));
        expect(posicao('infModal')).toBeLessThan(posicao('infDoc>'));
        expect(posicao('infDoc>')).toBeLessThan(posicao('tot>'));
        expect(posicao('infANTT>')).toBeLessThan(posicao('veicTracao>'));
        expect(xmlAssinado.indexOf('<cMunDescarga>')).toBeLessThan(xmlAssinado.indexOf('<xMunDescarga>'));
    });

    it('preenche totais (qNFe) a partir dos documentos quando não informados', () => {
        const { service } = criar();
        const { MDFe } = service.montar(mdfeRodoviario().MDFe);
        expect(MDFe.infMDFe.tot.qNFe).toBe(1);
        expect(MDFe.infMDFe.tot.qCTe).toBeUndefined();
    });

    it('gera cMDF aleatório de 8 dígitos (diferente do nMDF) quando não informado', () => {
        const { service } = criar();
        const mdfe = mdfeRodoviario().MDFe;
        delete mdfe.infMDFe.ide.cMDF;
        const { MDFe, chMDFe } = service.montar(mdfe);
        expect(String(MDFe.infMDFe.ide.cMDF)).toMatch(/^\d{8}$/);
        expect(chMDFe.substring(35, 43)).toBe(MDFe.infMDFe.ide.cMDF);
        expect(validarChaveMDFe(chMDFe)).toBeUndefined();
    });

    it('usa CPF do emitente (zeros à esquerda na chave) e valida o documento', () => {
        const { service } = criar();
        const mdfe = mdfeRodoviario().MDFe;
        delete mdfe.infMDFe.emit.CNPJ;
        mdfe.infMDFe.emit.CPF = '12345678909';
        mdfe.infMDFe.ide.serie = 930;
        const { chMDFe, xmlAssinado } = service.montar(mdfe);
        expect(chMDFe.substring(6, 20)).toBe('00012345678909');
        expect(xmlAssinado).toContain('<CPF>12345678909</CPF>');

        mdfe.infMDFe.emit.CPF = '12345678900';
        expect(() => service.montar(mdfe)).toThrow('CPF do emitente é inválido');
    });

    it('aceita CNPJ alfanumérico no emitente (DV por ASCII - 48)', () => {
        const { service } = criar();
        const mdfe = mdfeRodoviario().MDFe;
        mdfe.infMDFe.emit.CNPJ = '12ABC34501DE35';
        const { chMDFe } = service.montar(mdfe);
        expect(chMDFe.substring(6, 20)).toBe('12ABC34501DE35');
        expect(validarChaveMDFe(chMDFe)).toBeUndefined();
    });

    it('reaproveita a chave quando infMDFe.Id é informado e rejeita Id com DV inválido', () => {
        const { service } = criar();
        const mdfe = mdfeRodoviario().MDFe;
        const { chMDFe } = service.montar(mdfeRodoviario().MDFe);

        mdfe.infMDFe.Id = `MDFe${chMDFe}`;
        expect(service.montar(mdfe).chMDFe).toBe(chMDFe);

        mdfe.infMDFe.Id = `MDFe${chMDFe.substring(0, 43)}${(Number(chMDFe[43]) + 1) % 10}`;
        expect(() => service.montar(mdfe)).toThrow('infMDFe.Id inválido');
    });

    it('rejeita tpAmb divergente do ambiente configurado', () => {
        const { service } = criar({ ambiente: 1 });
        expect(() => service.montar(mdfeRodoviario().MDFe)).toThrow('diverge do ambiente configurado');
    });

    it('exige o grupo do modal compatível com ide.modal e rejeita grupos de outro modal', () => {
        const { service } = criar();
        const mdfe = mdfeRodoviario().MDFe;
        mdfe.infMDFe.ide.modal = 2;
        expect(() => service.montar(mdfe)).toThrow('exige o grupo infModal.aereo');

        const outro = mdfeRodoviario().MDFe;
        outro.infMDFe.infModal.aereo = { nac: '0001', matr: 'PTABC', nVoo: '1234', cAerEmb: 'SBCT', cAerDes: 'SBGR', dVoo: '2024-10-15' };
        expect(() => service.montar(outro)).toThrow('contém grupos de outro modal');
    });

    it('valida tpEmis e o grupo infSolicNFF', () => {
        const { service } = criar();
        const nff = mdfeRodoviario().MDFe;
        nff.infMDFe.ide.tpEmis = 3;
        expect(() => service.montar(nff)).toThrow('exige o grupo infSolicNFF');

        const normal = mdfeRodoviario().MDFe;
        normal.infMDFe.infSolicNFF = { xSolic: 'solicitacao' };
        expect(() => service.montar(normal)).toThrow('só pode ser informado quando tpEmis=3');

        const invalido = mdfeRodoviario().MDFe;
        invalido.infMDFe.ide.tpEmis = 7;
        expect(() => service.montar(invalido)).toThrow('tpEmis 7 inválido');
    });

    it('na contingência off-line (tpEmis=2) assina a chave no QR Code (sign RSA-SHA1)', () => {
        const { service } = criar();
        const mdfe = mdfeRodoviario().MDFe;
        mdfe.infMDFe.ide.tpEmis = 2;
        const { chMDFe, qrCodMDFe } = service.montar(mdfe);

        const match = qrCodMDFe.match(/^(.*)\?chMDFe=(\d{44})&tpAmb=2&sign=(.+)$/);
        expect(match).not.toBeNull();
        expect(match![2]).toBe(chMDFe);
        expect(chMDFe[34]).toBe('2');
        const ok = createVerify('RSA-SHA1').update(chMDFe).verify(PUBLIC_PEM, match![3], 'base64');
        expect(ok).toBe(true);
    });
});

describe('MDFEAutorizacaoService - transmissão', () => {
    const protXml = (cStat: string, chave: string) =>
        `<protMDFe versao="3.00"><infProt Id="MDFe135240000000001"><tpAmb>2</tpAmb><verAplic>RS20240101</verAplic><chMDFe>${chave}</chMDFe>` +
        `<dhRecbto>2024-10-15T10:00:05-03:00</dhRecbto><nProt>941240000000001</nProt><digVal>abc=</digVal><cStat>${cStat}</cStat><xMotivo>Autorizado o uso do MDF-e</xMotivo></infProt></protMDFe>`;

    function retorno(chave: string, cStat = '100') {
        return `<?xml version="1.0"?><soap:Envelope xmlns:soap="http://www.w3.org/2003/05/soap-envelope"><soap:Body><mdfeRecepcaoResult xmlns="http://www.portalfiscal.inf.br/mdfe/wsdl/MDFeRecepcaoSinc">` +
            `<retMDFe xmlns="http://www.portalfiscal.inf.br/mdfe" versao="3.00"><tpAmb>2</tpAmb><verAplic>RS</verAplic><cStat>104</cStat><xMotivo>Lote processado</xMotivo>${protXml(cStat, chave)}</retMDFe></mdfeRecepcaoResult></soap:Body></soap:Envelope>`;
    }

    it('compacta o XML em GZip/Base64, usa SOAP 1.2 e devolve protocolo, xmlAssinado e mdfeProc', async () => {
        const pako = require('pako');
        let corpoEnviado = '';
        let chaveEnviada = '';
        const gerarConsulta = {
            gerarConsulta: jest.fn(async (xml: string, metodo: string, _an: boolean, versao: string, mod: string, _r: boolean, _t: string, tag: string) => {
                corpoEnviado = xml;
                expect(metodo).toBe('MDFeAutorizacao');
                expect(versao).toBe('3.00');
                expect(mod).toBe('MDFe');
                expect(tag).toBe('mdfeDadosMsg');
                return { xmlFormated: `<soap>${xml}</soap>`, agent: {}, webServiceUrl: 'https://mdfe-homologacao.svrs.rs.gov.br/ws/MDFeRecepcaoSinc/MDFeRecepcaoSinc.asmx', action: 'acao' };
            }),
        };
        const axios = {
            post: jest.fn(async (_url: string, _body: string, cfg: any) => {
                expect(cfg.headers['Content-Type']).toContain('application/soap+xml');
                const xml = pako.ungzip(Buffer.from(corpoEnviado, 'base64'), { to: 'string' });
                chaveEnviada = xml.match(/Id="MDFe(\d{44})"/)![1];
                return { data: retorno(chaveEnviada) };
            }),
        };
        const { service } = criar({}, gerarConsulta, axios);
        (service as any).utility.salvaConsulta = jest.fn();
        (service as any).utility.salvaRetorno = jest.fn();
        (service as any).environment.getHttpAgent = () => ({});

        const resultado = await service.Exec(mdfeRodoviario());

        expect(resultado.success).toBe(true);
        expect(resultado.xMotivo).toEqual([{ chMDFe: chaveEnviada, cStat: '100', xMotivo: 'Autorizado o uso do MDF-e' }]);
        expect(resultado.xmls[0].protMDFe?.infProt.nProt).toBe('941240000000001');
        expect(resultado.xmls[0].xmlAssinado).toContain('<Signature');
        expect(resultado.xmls[0].xmlProc).toMatch(/^<\?xml version="1.0" encoding="UTF-8"\?><mdfeProc versao="3.00" xmlns="http:\/\/www.portalfiscal.inf.br\/mdfe"><MDFe/);
        expect(resultado.xmls[0].xmlProc).toContain('<protMDFe');
        expect(resultado.xmls[0].xmlProc).toMatch(/<\/protMDFe><\/mdfeProc>$/);
        expect(axios.post).toHaveBeenCalledTimes(1);
    });

    it('transmite um array de MDF-e em chamadas sequenciais separadas', async () => {
        const gerarConsulta = { gerarConsulta: jest.fn(async (xml: string) => ({ xmlFormated: xml, agent: {}, webServiceUrl: 'u', action: 'a' })) };
        let n = 0;
        const axios = { post: jest.fn(async () => ({ data: retorno('4124101122233300018158001000000001' + String(++n).padStart(9, '0')) })) };
        const { service } = criar({}, gerarConsulta, axios);
        (service as any).utility.salvaConsulta = jest.fn();
        (service as any).utility.salvaRetorno = jest.fn();
        (service as any).environment.getHttpAgent = () => ({});

        const a = mdfeRodoviario().MDFe;
        const b = mdfeRodoviario().MDFe;
        b.infMDFe.ide.nMDF = 2;
        b.infMDFe.ide.cMDF = '87654321';
        const resultado = await service.Exec({ MDFe: [a, b] });

        expect(axios.post).toHaveBeenCalledTimes(2);
        expect(resultado.xmls).toHaveLength(2);
    });

    it('não transmite quando o XML não passa no schema (campo desconhecido)', async () => {
        const gerarConsulta = { gerarConsulta: jest.fn() };
        const { service } = criar({}, gerarConsulta, { post: jest.fn() });
        (service as any).utility.salvaConsulta = jest.fn();
        (service as any).utility.salvaRetorno = jest.fn();
        const mdfe = mdfeRodoviario();
        mdfe.MDFe.infMDFe.ide.campoInexistente = 'x';

        await expect(service.Exec(mdfe)).rejects.toThrow(/campoInexistente/);
        expect(gerarConsulta.gerarConsulta).not.toHaveBeenCalled();
    });
});

describe('MDFEAutorizacaoService - contingência', () => {
    it('ExecGerarXml devolve XML assinado e QR Code sem transmitir', async () => {
        const gerarConsulta = { gerarConsulta: jest.fn() };
        const { service } = criar({}, gerarConsulta, { post: jest.fn() });
        const mdfe = mdfeRodoviario();
        mdfe.MDFe.infMDFe.ide.tpEmis = 2;

        const [montado] = await service.ExecGerarXml(mdfe);

        expect(montado.chMDFe[34]).toBe('2');
        expect(montado.qrCodMDFe).toContain('&sign=');
        expect(gerarConsulta.gerarConsulta).not.toHaveBeenCalled();
    });

    it('ExecTransmitirContingencia só aceita tpEmis=2, exige cMDF/Id e respeita o prazo de 168 h', async () => {
        const { service } = criar();

        const normal = mdfeRodoviario();
        await expect(service.ExecTransmitirContingencia(normal)).rejects.toThrow('tpEmis=1 inválido');

        const semChave = mdfeRodoviario();
        semChave.MDFe.infMDFe.ide.tpEmis = 2;
        delete semChave.MDFe.infMDFe.ide.cMDF;
        await expect(service.ExecTransmitirContingencia(semChave)).rejects.toThrow('informe ide.cMDF');

        const vencido = mdfeRodoviario();
        vencido.MDFe.infMDFe.ide.tpEmis = 2;
        vencido.MDFe.infMDFe.ide.dhEmi = '2020-01-01T10:00:00-03:00';
        await expect(service.ExecTransmitirContingencia(vencido)).rejects.toThrow('Prazo de 168 horas');
    });
});
