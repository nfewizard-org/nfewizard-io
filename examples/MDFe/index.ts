import { MDFEWizard, MDFe } from '@nfewizard/mdfe';
// DAMDFE (PDF) é opcional: instale também @nfewizard/danfe
import { MDFE_GerarDamdfe } from '@nfewizard/danfe';

/**
 * Exemplo de uso do pacote MDF-e: status do serviço, autorização (modal rodoviário), DAMDFE,
 * consulta de situação, não encerrados e encerramento.
 *
 * Por padrão só roda status + autorização + DAMDFE (seguros em homologação). Descomente as
 * demais chamadas conforme necessário. Substitua os dados fictícios (CNPJ, IE, chaves, protocolos).
 */
const testMDFe = async () => {
    const mdfe = new MDFEWizard();

    await mdfe.NFE_LoadEnvironment({
        config: {
            dfe: {
                baixarXMLDistribuicao: true,
                pathXMLDistribuicao: 'tmp/DistribuicaoDFe',
                armazenarXMLAutorizacao: true,
                pathXMLAutorizacao: 'tmp/Autorizacao',
                armazenarXMLRetorno: true,
                pathXMLRetorno: 'tmp/RequestLogs',
                armazenarXMLConsulta: true,
                pathXMLConsulta: 'tmp/RequestLogs',
                armazenarXMLConsultaComTagSoap: false,
                armazenarRetornoEmJSON: false,
                pathRetornoEmJSON: 'tmp/DistribuicaoDFe',

                pathCertificado: '../certificate/certificate.pfx',
                senhaCertificado: 'SUA_SENHA_CERTIFICADO',
                UF: 'PR',
                CPFCNPJ: '00000000000000',
            },
            nfe: {
                // O MDF-e usa o mesmo bloco `nfe` de configuração (ambiente: 1 produção, 2 homologação)
                ambiente: 2,
                versaoDF: '4.00',
                idCSC: 1,
                tokenCSC: '',
            },
            lib: {
                connection: { timeout: 30000 },
                log: { exibirLogNoConsole: true, armazenarLogs: true, pathLogs: 'tmp/Logs' },
                useOpenSSL: false,
                useForSchemaValidation: 'validateSchemaJsBased',
            },
        },
    });

    // 1) Status do serviço (cStat 107 = em operação)
    await mdfe.MDFE_ConsultaStatusServico();

    // 2) Autorização do MDF-e modal rodoviário. Chave, cDV, cMDF, QR Code, Id e assinatura são calculados pela lib.
    const payload: MDFe = {
        MDFe: {
            infMDFe: {
                ide: {
                    cUF: 41,
                    tpAmb: 2,
                    tpEmit: 1, // 1 = prestador de serviço de transporte
                    tpTransp: 1, // 1 = ETC
                    mod: 58,
                    serie: 1,
                    nMDF: 1,
                    cMDF: '12345678',
                    cDV: 0, // recalculado pela lib
                    modal: 1, // 1 = rodoviário
                    dhEmi: new Date().toISOString(),
                    tpEmis: 1, // 1 = normal; 2 = contingência off-line
                    procEmi: 0,
                    verProc: '1.0.0',
                    UFIni: 'PR',
                    UFFim: 'SP',
                    infMunCarrega: [{ cMunCarrega: '4106902', xMunCarrega: 'CURITIBA' }],
                },
                emit: {
                    CNPJ: '00000000000000',
                    IE: '1234567890',
                    xNome: 'TRANSPORTADORA TESTE LTDA',
                    enderEmit: { xLgr: 'RUA TESTE', nro: '100', xBairro: 'CENTRO', cMun: '4106902', xMun: 'CURITIBA', CEP: '80000000', UF: 'PR' },
                },
                infModal: {
                    rodo: {
                        infANTT: { RNTRC: '12345678' },
                        veicTracao: {
                            placa: 'ABC1D23',
                            tara: '8000',
                            tpRod: '03',
                            tpCar: '02',
                            UF: 'PR',
                            condutor: [{ xNome: 'JOAO DA SILVA', CPF: '12345678909' }],
                        },
                    },
                },
                infDoc: {
                    infMunDescarga: [
                        {
                            cMunDescarga: '3550308',
                            xMunDescarga: 'SAO PAULO',
                            infNFe: [{ chNFe: '41241011222333000181550010000000011123456780' }],
                        },
                    ],
                },
                tot: { vCarga: '1500.00', cUnid: '01', qCarga: '500.0000' }, // qNFe/qCTe/qMDFe são calculados
            },
        },
    };

    const retorno = await mdfe.MDFE_Autorizacao(payload); // lança erro se a SEFAZ rejeitar
    const { MDFe: mdfeAutorizado, protMDFe, xmlProc } = retorno.xmls[0];
    const chave = protMDFe!.infProt.chMDFe;
    console.log(retorno.success, retorno.xMotivo, chave);

    // 3) DAMDFE (PDF) a partir do retorno; também aceita { xml: xmlProc, outputPath }
    await MDFE_GerarDamdfe({ data: { MDFe: mdfeAutorizado, protMDFe }, chave, outputPath: 'tmp/damdfe.pdf' });
    void xmlProc;

    // 4) Consulta da situação e MDF-e não encerrados do emitente
    // await mdfe.MDFE_ConsultaProtocolo(chave);
    // await mdfe.MDFE_ConsultaNaoEncerrados({ CNPJ: '00000000000000' });

    // 5) Encerramento (obrigatório ao fim da viagem) e cancelamento
    // await mdfe.MDFE_Encerramento({
    //     evento: { chMDFe: chave, detEvento: { nProt: protMDFe!.infProt.nProt!, dtEnc: '2025-01-16', cUF: 41, cMun: '3550308' } },
    // });
    // await mdfe.MDFE_Cancelamento({
    //     evento: { chMDFe: chave, detEvento: { nProt: protMDFe!.infProt.nProt!, xJust: 'Justificativa com ao menos 15 caracteres' } },
    // });

    // 6) Distribuição DFe por último NSU
    // await mdfe.MDFE_DistribuicaoDFePorUltNSU({ CNPJ: '00000000000000', distNSU: { ultNSU: 0 } });
};

testMDFe().catch(console.error);
