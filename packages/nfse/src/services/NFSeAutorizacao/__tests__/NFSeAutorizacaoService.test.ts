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
const NFSeAutorizacaoService = require('../NFSeAutorizacaoService').default;
import { NFSe } from '@nfewizard/types/nfse';

const buildRequest = (): NFSe => ({
  DPS: {
    infDps: {
      tpAmb: 2,
      dhEmi: '2026-02-25T08:12:28-03:00',
      verAplic: '1.0.0',
      serie: '1',
      nDPS: '3407',
      dCompet: '2026-02-25',
      tpEmit: 1,
      cLocEmi: '3554102',
      prest: {
        CNPJ: '23903417000160',
        regTrib: {
          opSimpNac: 1,
          regEspTrib: 0,
        },
      },
      toma: {
        CPF: '46544154830',
        xNome: 'NOTA FISCAL EMITIDA EM AMBIENTE DE HOMOLOGACAO - SEM VALOR FISCAL',
        end: {
          endNac: {
            cMun: '3554102',
            CEP: '12040859',
          },
          xLgr: 'Rua Capitão Bernardo Sanches Pimenta',
          nro: '162',
          xBairro: 'Esplada Independência',
        },
      },
      serv: {
        locPrest: {
          cLocPrestacao: '3554102',
        },
        cServ: {
          cTribNac: '110101',
          xDescServ: 'SERVICOS DE DESENVOLVIMENTO DE PROGRAMAS DE COMPUTADOR SOB ENCOMENDA',
          cNBS: '106043000',
        },
      },
      valores: {
        vServPrest: {
          vServ: 100,
        },
        trib: {
          tribMun: {
            tribISSQN: 1,
            tpRetISSQN: 1,
          },
          totTrib: {
            vTotTrib: {
              vTotTribFed: 10,
              vTotTribEst: 5,
              vTotTribMun: 4,
            },
          },
        },
      },
    },
  },
});

const buildEnvironment = (versao?: string) => ({
  getConfig: () => ({
    dfe: {
      armazenarXMLConsulta: true,
      pathXMLConsulta: 'tmp/NFSe/RequestLogs',
      armazenarXMLRetorno: true,
      pathXMLRetorno: 'tmp/NFSe/Retorno',
      armazenarRetornoEmJSON: true,
      pathRetornoEmJSON: 'tmp/NFSe/RetornoJSON',
      armazenarXMLAutorizacao: false,
      pathXMLAutorizacao: 'tmp/NFSe/Autorizacao',
      incluirTimestampNoNomeDosArquivos: false,
    },
    nfse: {
      ambiente: 2,
      versao,
    },
  }),
  getHttpAgent: () => ({})
});

const buildService = (axiosPost: jest.Mock, versao?: string) => {
  const environment = buildEnvironment(versao) as any;
  const utility = {
    getWebServiceUrlNFSe: jest.fn().mockReturnValue('https://nfse.test/webservice'),
    salvaJSON: jest.fn(),
    salvaXML: jest.fn(),
  } as any;
  const xmlBuilder = {
    gerarXml: jest.fn().mockImplementation((xmlObject: any) => `<?xml version="1.0" encoding="UTF-8"?><DPS><infDPS Id="${xmlObject.infDPS.$.Id}"></infDPS></DPS>`),
    assinarXML: jest.fn().mockImplementation((xml: string) => xml),
  } as any;
  const saveFiles = {
    salvaArquivos: jest.fn(),
  } as any;
  const gerarConsulta = {
    gerarConsulta: jest.fn(),
  } as any;
  const axios = {
    post: axiosPost,
  } as any;
  let xmlObject: any;

  const service = new NFSeAutorizacaoService(environment, utility, xmlBuilder, axios, saveFiles, gerarConsulta);

  xmlBuilder.gerarXml.mockImplementation((currentXmlObject: any) => {
    xmlObject = currentXmlObject;
    return `<?xml version="1.0" encoding="UTF-8"?><DPS><infDPS Id="${currentXmlObject.infDPS.$.Id}"></infDPS></DPS>`;
  });

  return {
    service,
    utility,
    saveFiles,
    xmlBuilder,
    getXmlObject: () => xmlObject,
  };
};

describe('NFSeAutorizacaoService', () => {
  it('saves the signed DPS XML and the sent JSON payload', async () => {
    const axiosPost = jest.fn().mockResolvedValue({
      data: {
        chaveAcesso: 'CHAVE-TESTE',
      },
    });

    const { service, utility, saveFiles } = buildService(axiosPost);

    const response = await service.Exec(buildRequest());

    expect(response.success).toBe(true);
    expect(saveFiles.salvaArquivos).toHaveBeenCalledTimes(1);
    expect(utility.salvaXML).toHaveBeenCalledWith(expect.objectContaining({
      fileName: 'NFSe_Autorizacao-consulta',
      data: expect.stringContaining('<DPS'),
    }));
    expect(utility.salvaJSON).toHaveBeenCalledWith(expect.objectContaining({
      fileName: 'NFSe_Autorizacao-consulta-json',
      data: expect.objectContaining({
        dpsXmlGZipB64: expect.any(String),
      }),
    }));
  });

  it('stores an error marker when the transport fails without a response body', async () => {
    const axiosPost = jest.fn().mockRejectedValue(new Error('unable to get local issuer certificate'));

    const { service, utility } = buildService(axiosPost);

    await expect(service.Exec(buildRequest())).rejects.toThrow('unable to get local issuer certificate');

    const returnCall = utility.salvaJSON.mock.calls.find(([arg]: any[]) => arg.fileName === 'NFSe_Autorizacao-retorno');
    expect(returnCall?.[0].data).toEqual(expect.objectContaining({
      sucesso: false,
      metodo: 'NFSe_Autorizacao',
      mensagem: 'unable to get local issuer certificate',
    }));

    const consultaJsonCall = utility.salvaJSON.mock.calls.find(([arg]: any[]) => arg.fileName === 'NFSe_Autorizacao-consulta-json');
    expect(consultaJsonCall?.[0].data).toEqual(expect.objectContaining({
      dpsXmlGZipB64: expect.any(String),
    }));
  });

  it('normalizes DPS dates and preserves schema order for nested groups', async () => {
    const axiosPost = jest.fn().mockResolvedValue({
      data: {
        chaveAcesso: 'CHAVE-TESTE',
      },
    });

    const { service, getXmlObject } = buildService(axiosPost);
    const baseRequest = buildRequest();
    const baseInfDps = baseRequest.DPS as any;

    await service.Exec({
      DPS: {
        infDps: {
          ...baseInfDps.infDps,
          dhEmi: '2026-02-25T11:12:28.000Z',
          dCompet: '20260225',
          prest: {
            ...baseInfDps.infDps.prest,
            end: {
              endNac: {
                CEP: '12040859',
                cMun: '3554102',
              },
              xLgr: 'Rua Capitão Bernardo Sanches Pimenta',
              nro: '162',
              xBairro: 'Esplada Independência',
            },
          },
          serv: {
            locPrest: {
              cLocPrestacao: '3554102',
            },
            cServ: {
              cNBS: '106043000',
              cIntContrib: 'INT-01',
              xDescServ: 'SERVICOS DE DESENVOLVIMENTO DE PROGRAMAS DE COMPUTADOR SOB ENCOMENDA',
              cTribMun: '1234',
              cTribNac: '110101',
            },
          },
        },
      },
    });

    const xmlObject = getXmlObject();

    expect(xmlObject.infDPS.dhEmi).toBe('2026-02-25T08:12:28-03:00');
    expect(xmlObject.infDPS.dCompet).toBe('2026-02-25');
    expect(Object.keys(xmlObject.infDPS)).toEqual([
      'tpAmb',
      'dhEmi',
      'verAplic',
      'serie',
      'nDPS',
      'dCompet',
      'tpEmit',
      'finNFSe',
      'cLocEmi',
      'prest',
      'toma',
      'indDest',
      'serv',
      'valores',
      '$',
    ]);
    expect(Object.keys(xmlObject.infDPS.prest.end.endNac)).toEqual(['cMun', 'CEP']);
    expect(Object.keys(xmlObject.infDPS.serv.cServ)).toEqual([
      'cTribNac',
      'cTribMun',
      'cNBS',
      'cIntContrib',
      'xDescServ',
    ]);
  });

  it('deriva o CST e o CSTReg a partir do cClassTrib no bloco IBSCBS (RN 627), nunca informado a parte', async () => {
    const axiosPost = jest.fn().mockResolvedValue({
      data: {
        chaveAcesso: 'CHAVE-TESTE',
      },
    });

    const { service, getXmlObject } = buildService(axiosPost);
    const baseRequest = buildRequest();
    const baseInfDps = baseRequest.DPS as any;

    await service.Exec({
      DPS: {
        infDps: {
          ...baseInfDps.infDps,
          IBSCBS: {
            finNFSe: 0,
            cIndOp: '000001',
            indDest: 0,
            valores: {
              trib: {
                gIBSCBS: {
                  cClassTrib: '000001',
                  gTribRegular: {
                    cClassTribReg: '200002',
                  },
                },
              },
            },
          },
        },
      },
    });

    const xmlObject = getXmlObject();
    const trib = xmlObject.infDPS.IBSCBS.valores.trib;
    const gIBSCBS = trib.gIBSCBS;

    // Leiaute 1.02: finNFSe/indDest no infDPS e CST/cClassTrib em trib (fora de gIBSCBS)
    expect(Object.keys(xmlObject.infDPS.IBSCBS)).toEqual(['cIndOp', 'valores']);
    expect(xmlObject.infDPS.finNFSe).toBe(0);
    expect(xmlObject.infDPS.indDest).toBe(0);
    expect(Object.keys(trib)).toEqual(['CST', 'cClassTrib', 'gIBSCBS']);
    expect(trib.CST).toBe('000');
    expect(trib.cClassTrib).toBe('000001');
    expect(Object.keys(gIBSCBS)).toEqual(['gTribRegular']);
    expect(Object.keys(gIBSCBS.gTribRegular)).toEqual(['CSTReg', 'cClassTribReg']);
    expect(gIBSCBS.gTribRegular.CSTReg).toBe('200');
    expect(gIBSCBS.gTribRegular.cClassTribReg).toBe('200002');
  });

  it('mantém o IBSCBS do leiaute 1.01 quando nfse.versao = 1.01', async () => {
    const axiosPost = jest.fn().mockResolvedValue({ data: { chaveAcesso: 'CHAVE-TESTE' } });
    const { service, getXmlObject } = buildService(axiosPost, '1.01');
    const baseInfDps = buildRequest().DPS as any;

    await service.Exec({
      DPS: {
        infDps: {
          ...baseInfDps.infDps,
          IBSCBS: {
            cIndOp: '000001',
            valores: { trib: { gIBSCBS: { cClassTrib: '000001' } } },
          },
        },
      },
    });

    const xmlObject = getXmlObject();

    expect(xmlObject.$.versao).toBe('1.01');
    expect(xmlObject.infDPS.finNFSe).toBeUndefined();
    expect(Object.keys(xmlObject.infDPS.IBSCBS)).toEqual(['finNFSe', 'cIndOp', 'indDest', 'valores']);
    expect(Object.keys(xmlObject.infDPS.IBSCBS.valores.trib.gIBSCBS)).toEqual(['CST', 'cClassTrib']);
    expect(Object.keys(xmlObject.infDPS.serv.cServ)).toEqual(['cTribNac', 'xDescServ', 'cNBS']);
  });

  it('normaliza gReeRepRes do IBSCBS (leiaute 1.01) e rejeita documento sem identificacao', async () => {
    const axiosPost = jest.fn().mockResolvedValue({
      data: {
        chaveAcesso: 'CHAVE-TESTE',
      },
    });

    const { service, getXmlObject } = buildService(axiosPost, '1.01');
    const baseRequest = buildRequest();
    const baseInfDps = baseRequest.DPS as any;

    const ibscbsBase = {
      finNFSe: 0,
      cIndOp: '000001',
      indDest: 0,
      valores: {
        trib: {
          gIBSCBS: {
            cClassTrib: '000001',
          },
        },
      },
    };

    await service.Exec({
      DPS: {
        infDps: {
          ...baseInfDps.infDps,
          IBSCBS: {
            ...ibscbsBase,
            valores: {
              ...ibscbsBase.valores,
              gReeRepRes: {
                documentos: [
                  {
                    docOutro: { nDoc: '123', xDoc: 'Nota de terceiro' },
                    dtEmiDoc: '2026-02-20',
                    dtCompDoc: '2026-02-20',
                    tpReeRepRes: '01',
                    vlrReeRepRes: 50,
                  },
                ],
              },
            },
          },
        },
      },
    });

    const xmlObject = getXmlObject();
    const documento = xmlObject.infDPS.IBSCBS.valores.gReeRepRes.documentos[0];

    expect(Object.keys(documento)).toEqual(['docOutro', 'dtEmiDoc', 'dtCompDoc', 'tpReeRepRes', 'vlrReeRepRes']);

    const { service: serviceInvalido } = buildService(axiosPost, '1.01');

    await expect(
      serviceInvalido.Exec({
        DPS: {
          infDps: {
            ...baseInfDps.infDps,
            IBSCBS: {
              ...ibscbsBase,
              valores: {
                ...ibscbsBase.valores,
                gReeRepRes: {
                  documentos: [
                    {
                      dtEmiDoc: '2026-02-20',
                      dtCompDoc: '2026-02-20',
                      tpReeRepRes: '01',
                      vlrReeRepRes: 50,
                    },
                  ],
                },
              },
            },
          },
        },
      })
    ).rejects.toThrow('IBSCBS.valores.gReeRepRes: cada documento precisa informar dFeNacional, docFiscalOutro ou docOutro.');
  });
});