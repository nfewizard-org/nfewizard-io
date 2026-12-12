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

// ARQUIVO GERADO a partir dos schemas oficiais PL_MDFe 3.00b (NT 2025.001 v1.05). Não edite manualmente.

/**
 * Árvore com a ordem dos elementos (xs:sequence) de cada grupo do leiaute do MDF-e, dos modais e dos
 * eventos. O schema exige a sequência exata; a lib usa esta árvore para reposicionar as chaves do
 * payload, de modo que o consumidor possa informar os campos em qualquer ordem.
 * `1` indica elemento simples; um objeto indica grupo; `{ __any__: 1 }` indica o XML do modal (`infModal`).
 */
export type OrdemSchema = { [elemento: string]: 1 | OrdemSchema };

export const ORDEM_SCHEMA: Record<string, OrdemSchema> = {
 "MDFe": {
  "ide": {
   "cUF": 1,
   "tpAmb": 1,
   "tpEmit": 1,
   "tpTransp": 1,
   "mod": 1,
   "serie": 1,
   "nMDF": 1,
   "cMDF": 1,
   "cDV": 1,
   "modal": 1,
   "dhEmi": 1,
   "tpEmis": 1,
   "procEmi": 1,
   "verProc": 1,
   "UFIni": 1,
   "UFFim": 1,
   "infMunCarrega": {
    "cMunCarrega": 1,
    "xMunCarrega": 1
   },
   "infPercurso": {
    "UFPer": 1
   },
   "dhIniViagem": 1,
   "indCanalVerde": 1,
   "indCarregaPosterior": 1
  },
  "emit": {
   "CNPJ": 1,
   "CPF": 1,
   "IE": 1,
   "xNome": 1,
   "xFant": 1,
   "enderEmit": {
    "xLgr": 1,
    "nro": 1,
    "xCpl": 1,
    "xBairro": 1,
    "cMun": 1,
    "xMun": 1,
    "CEP": 1,
    "UF": 1,
    "fone": 1,
    "email": 1
   }
  },
  "infModal": {
   "__any__": 1
  },
  "infDoc": {
   "infMunDescarga": {
    "cMunDescarga": 1,
    "xMunDescarga": 1,
    "infCTe": {
     "chCTe": 1,
     "SegCodBarra": 1,
     "indReentrega": 1,
     "infUnidTransp": {
      "tpUnidTransp": 1,
      "idUnidTransp": 1,
      "lacUnidTransp": {
       "nLacre": 1
      },
      "infUnidCarga": {
       "tpUnidCarga": 1,
       "idUnidCarga": 1,
       "lacUnidCarga": {
        "nLacre": 1
       },
       "qtdRat": 1
      },
      "qtdRat": 1
     },
     "peri": {
      "nONU": 1,
      "xNomeAE": 1,
      "xClaRisco": 1,
      "grEmb": 1,
      "qTotProd": 1,
      "qVolTipo": 1
     },
     "infEntregaParcial": {
      "qtdTotal": 1,
      "qtdParcial": 1
     },
     "indPrestacaoParcial": 1,
     "infNFePrestParcial": {
      "chNFe": 1
     }
    },
    "infNFe": {
     "chNFe": 1,
     "SegCodBarra": 1,
     "indReentrega": 1,
     "infUnidTransp": {
      "tpUnidTransp": 1,
      "idUnidTransp": 1,
      "lacUnidTransp": {
       "nLacre": 1
      },
      "infUnidCarga": {
       "tpUnidCarga": 1,
       "idUnidCarga": 1,
       "lacUnidCarga": {
        "nLacre": 1
       },
       "qtdRat": 1
      },
      "qtdRat": 1
     },
     "peri": {
      "nONU": 1,
      "xNomeAE": 1,
      "xClaRisco": 1,
      "grEmb": 1,
      "qTotProd": 1,
      "qVolTipo": 1
     }
    },
    "infMDFeTransp": {
     "chMDFe": 1,
     "indReentrega": 1,
     "infUnidTransp": {
      "tpUnidTransp": 1,
      "idUnidTransp": 1,
      "lacUnidTransp": {
       "nLacre": 1
      },
      "infUnidCarga": {
       "tpUnidCarga": 1,
       "idUnidCarga": 1,
       "lacUnidCarga": {
        "nLacre": 1
       },
       "qtdRat": 1
      },
      "qtdRat": 1
     },
     "peri": {
      "nONU": 1,
      "xNomeAE": 1,
      "xClaRisco": 1,
      "grEmb": 1,
      "qTotProd": 1,
      "qVolTipo": 1
     }
    }
   }
  },
  "seg": {
   "infResp": {
    "respSeg": 1,
    "CNPJ": 1,
    "CPF": 1
   },
   "infSeg": {
    "xSeg": 1,
    "CNPJ": 1
   },
   "nApol": 1,
   "nAver": 1
  },
  "prodPred": {
   "tpCarga": 1,
   "xProd": 1,
   "cEAN": 1,
   "NCM": 1,
   "infLotacao": {
    "infLocalCarrega": {
     "CEP": 1,
     "latitude": 1,
     "longitude": 1
    },
    "infLocalDescarrega": {
     "CEP": 1,
     "latitude": 1,
     "longitude": 1
    }
   }
  },
  "tot": {
   "qCTe": 1,
   "qNFe": 1,
   "qMDFe": 1,
   "vCarga": 1,
   "cUnid": 1,
   "qCarga": 1
  },
  "lacres": {
   "nLacre": 1
  },
  "autXML": {
   "CNPJ": 1,
   "CPF": 1
  },
  "infAdic": {
   "infAdFisco": 1,
   "infCpl": 1
  },
  "infRespTec": {
   "CNPJ": 1,
   "xContato": 1,
   "email": 1,
   "fone": 1,
   "idCSRT": 1,
   "hashCSRT": 1
  },
  "infSolicNFF": {
   "xSolic": 1
  },
  "infPAA": {
   "CNPJPAA": 1,
   "PAASignature": {
    "SignatureValue": 1,
    "RSAKeyValue": {
     "Modulus": 1,
     "Exponent": 1
    }
   }
  }
 },
 "MDFeRoot": {
  "infMDFe": {
   "ide": {
    "cUF": 1,
    "tpAmb": 1,
    "tpEmit": 1,
    "tpTransp": 1,
    "mod": 1,
    "serie": 1,
    "nMDF": 1,
    "cMDF": 1,
    "cDV": 1,
    "modal": 1,
    "dhEmi": 1,
    "tpEmis": 1,
    "procEmi": 1,
    "verProc": 1,
    "UFIni": 1,
    "UFFim": 1,
    "infMunCarrega": {
     "cMunCarrega": 1,
     "xMunCarrega": 1
    },
    "infPercurso": {
     "UFPer": 1
    },
    "dhIniViagem": 1,
    "indCanalVerde": 1,
    "indCarregaPosterior": 1
   },
   "emit": {
    "CNPJ": 1,
    "CPF": 1,
    "IE": 1,
    "xNome": 1,
    "xFant": 1,
    "enderEmit": {
     "xLgr": 1,
     "nro": 1,
     "xCpl": 1,
     "xBairro": 1,
     "cMun": 1,
     "xMun": 1,
     "CEP": 1,
     "UF": 1,
     "fone": 1,
     "email": 1
    }
   },
   "infModal": {
    "__any__": 1
   },
   "infDoc": {
    "infMunDescarga": {
     "cMunDescarga": 1,
     "xMunDescarga": 1,
     "infCTe": {
      "chCTe": 1,
      "SegCodBarra": 1,
      "indReentrega": 1,
      "infUnidTransp": {
       "tpUnidTransp": 1,
       "idUnidTransp": 1,
       "lacUnidTransp": {
        "nLacre": 1
       },
       "infUnidCarga": {
        "tpUnidCarga": 1,
        "idUnidCarga": 1,
        "lacUnidCarga": {
         "nLacre": 1
        },
        "qtdRat": 1
       },
       "qtdRat": 1
      },
      "peri": {
       "nONU": 1,
       "xNomeAE": 1,
       "xClaRisco": 1,
       "grEmb": 1,
       "qTotProd": 1,
       "qVolTipo": 1
      },
      "infEntregaParcial": {
       "qtdTotal": 1,
       "qtdParcial": 1
      },
      "indPrestacaoParcial": 1,
      "infNFePrestParcial": {
       "chNFe": 1
      }
     },
     "infNFe": {
      "chNFe": 1,
      "SegCodBarra": 1,
      "indReentrega": 1,
      "infUnidTransp": {
       "tpUnidTransp": 1,
       "idUnidTransp": 1,
       "lacUnidTransp": {
        "nLacre": 1
       },
       "infUnidCarga": {
        "tpUnidCarga": 1,
        "idUnidCarga": 1,
        "lacUnidCarga": {
         "nLacre": 1
        },
        "qtdRat": 1
       },
       "qtdRat": 1
      },
      "peri": {
       "nONU": 1,
       "xNomeAE": 1,
       "xClaRisco": 1,
       "grEmb": 1,
       "qTotProd": 1,
       "qVolTipo": 1
      }
     },
     "infMDFeTransp": {
      "chMDFe": 1,
      "indReentrega": 1,
      "infUnidTransp": {
       "tpUnidTransp": 1,
       "idUnidTransp": 1,
       "lacUnidTransp": {
        "nLacre": 1
       },
       "infUnidCarga": {
        "tpUnidCarga": 1,
        "idUnidCarga": 1,
        "lacUnidCarga": {
         "nLacre": 1
        },
        "qtdRat": 1
       },
       "qtdRat": 1
      },
      "peri": {
       "nONU": 1,
       "xNomeAE": 1,
       "xClaRisco": 1,
       "grEmb": 1,
       "qTotProd": 1,
       "qVolTipo": 1
      }
     }
    }
   },
   "seg": {
    "infResp": {
     "respSeg": 1,
     "CNPJ": 1,
     "CPF": 1
    },
    "infSeg": {
     "xSeg": 1,
     "CNPJ": 1
    },
    "nApol": 1,
    "nAver": 1
   },
   "prodPred": {
    "tpCarga": 1,
    "xProd": 1,
    "cEAN": 1,
    "NCM": 1,
    "infLotacao": {
     "infLocalCarrega": {
      "CEP": 1,
      "latitude": 1,
      "longitude": 1
     },
     "infLocalDescarrega": {
      "CEP": 1,
      "latitude": 1,
      "longitude": 1
     }
    }
   },
   "tot": {
    "qCTe": 1,
    "qNFe": 1,
    "qMDFe": 1,
    "vCarga": 1,
    "cUnid": 1,
    "qCarga": 1
   },
   "lacres": {
    "nLacre": 1
   },
   "autXML": {
    "CNPJ": 1,
    "CPF": 1
   },
   "infAdic": {
    "infAdFisco": 1,
    "infCpl": 1
   },
   "infRespTec": {
    "CNPJ": 1,
    "xContato": 1,
    "email": 1,
    "fone": 1,
    "idCSRT": 1,
    "hashCSRT": 1
   },
   "infSolicNFF": {
    "xSolic": 1
   },
   "infPAA": {
    "CNPJPAA": 1,
    "PAASignature": {
     "SignatureValue": 1,
     "RSAKeyValue": {
      "Modulus": 1,
      "Exponent": 1
     }
    }
   }
  },
  "infMDFeSupl": {
   "qrCodMDFe": 1
  }
 },
 "rodo": {
  "infANTT": {
   "RNTRC": 1,
   "infCIOT": {
    "CIOT": 1,
    "CPF": 1,
    "CNPJ": 1
   },
   "valePed": {
    "disp": {
     "CNPJForn": 1,
     "CNPJPg": 1,
     "CPFPg": 1,
     "nCompra": 1,
     "vValePed": 1,
     "tpValePed": 1
    },
    "categCombVeic": 1
   },
   "infContratante": {
    "xNome": 1,
    "CPF": 1,
    "CNPJ": 1,
    "idEstrangeiro": 1,
    "infContrato": {
     "NroContrato": 1,
     "vContratoGlobal": 1
    }
   },
   "infPag": {
    "xNome": 1,
    "CPF": 1,
    "CNPJ": 1,
    "idEstrangeiro": 1,
    "Comp": {
     "tpComp": 1,
     "vComp": 1,
     "xComp": 1
    },
    "vContrato": 1,
    "indAltoDesemp": 1,
    "indPag": 1,
    "vAdiant": 1,
    "indAntecipaAdiant": 1,
    "infPrazo": {
     "nParcela": 1,
     "dVenc": 1,
     "vParcela": 1
    },
    "tpAntecip": 1,
    "infBanc": {
     "codBanco": 1,
     "codAgencia": 1,
     "CNPJIPEF": 1,
     "PIX": 1
    }
   }
  },
  "veicTracao": {
   "cInt": 1,
   "placa": 1,
   "RENAVAM": 1,
   "tara": 1,
   "capKG": 1,
   "capM3": 1,
   "prop": {
    "CPF": 1,
    "CNPJ": 1,
    "RNTRC": 1,
    "xNome": 1,
    "IE": 1,
    "UF": 1,
    "tpProp": 1
   },
   "condutor": {
    "xNome": 1,
    "CPF": 1
   },
   "tpRod": 1,
   "tpCar": 1,
   "UF": 1
  },
  "veicReboque": {
   "cInt": 1,
   "placa": 1,
   "RENAVAM": 1,
   "tara": 1,
   "capKG": 1,
   "capM3": 1,
   "prop": {
    "CPF": 1,
    "CNPJ": 1,
    "RNTRC": 1,
    "xNome": 1,
    "IE": 1,
    "UF": 1,
    "tpProp": 1
   },
   "tpCar": 1,
   "UF": 1
  },
  "codAgPorto": 1,
  "lacRodo": {
   "nLacre": 1
  }
 },
 "aereo": {
  "nac": 1,
  "matr": 1,
  "nVoo": 1,
  "cAerEmb": 1,
  "cAerDes": 1,
  "dVoo": 1
 },
 "aquav": {
  "irin": 1,
  "tpEmb": 1,
  "cEmbar": 1,
  "xEmbar": 1,
  "nViag": 1,
  "cPrtEmb": 1,
  "cPrtDest": 1,
  "prtTrans": 1,
  "tpNav": 1,
  "infTermCarreg": {
   "cTermCarreg": 1,
   "xTermCarreg": 1
  },
  "infTermDescarreg": {
   "cTermDescarreg": 1,
   "xTermDescarreg": 1
  },
  "infEmbComb": {
   "cEmbComb": 1,
   "xBalsa": 1
  },
  "infUnidCargaVazia": {
   "idUnidCargaVazia": 1,
   "tpUnidCargaVazia": 1
  },
  "infUnidTranspVazia": {
   "idUnidTranspVazia": 1,
   "tpUnidTranspVazia": 1
  },
  "MMSI": 1
 },
 "ferrov": {
  "trem": {
   "xPref": 1,
   "dhTrem": 1,
   "xOri": 1,
   "xDest": 1,
   "qVag": 1
  },
  "vag": {
   "pesoBC": 1,
   "pesoR": 1,
   "tpVag": 1,
   "serie": 1,
   "nVag": 1,
   "nSeq": 1,
   "TU": 1
  }
 },
 "evCancMDFe": {
  "descEvento": 1,
  "nProt": 1,
  "xJust": 1
 },
 "evEncMDFe": {
  "descEvento": 1,
  "nProt": 1,
  "dtEnc": 1,
  "cUF": 1,
  "cMun": 1,
  "indEncPorTerceiro": 1
 },
 "evIncCondutorMDFe": {
  "descEvento": 1,
  "condutor": {
   "xNome": 1,
   "CPF": 1
  }
 },
 "evIncDFeMDFe": {
  "descEvento": 1,
  "nProt": 1,
  "cMunCarrega": 1,
  "xMunCarrega": 1,
  "infDoc": {
   "cMunDescarga": 1,
   "xMunDescarga": 1,
   "chNFe": 1
  }
 },
 "evPagtoOperMDFe": {
  "descEvento": 1,
  "nProt": 1,
  "infViagens": {
   "qtdViagens": 1,
   "nroViagem": 1
  },
  "infPag": {
   "xNome": 1,
   "CPF": 1,
   "CNPJ": 1,
   "idEstrangeiro": 1,
   "Comp": {
    "tpComp": 1,
    "vComp": 1,
    "xComp": 1
   },
   "vContrato": 1,
   "indPag": 1,
   "vAdiant": 1,
   "indAntecipaAdiant": 1,
   "infPrazo": {
    "nParcela": 1,
    "dVenc": 1,
    "vParcela": 1
   },
   "tpAntecip": 1,
   "infBanc": {
    "codBanco": 1,
    "codAgencia": 1,
    "CNPJIPEF": 1,
    "PIX": 1
   }
  }
 },
 "evConfirmaServMDFe": {
  "descEvento": 1,
  "nProt": 1
 },
 "evAlteracaoPagtoServMDFe": {
  "descEvento": 1,
  "nProt": 1,
  "infPag": {
   "xNome": 1,
   "CPF": 1,
   "CNPJ": 1,
   "idEstrangeiro": 1,
   "Comp": {
    "tpComp": 1,
    "vComp": 1,
    "xComp": 1
   },
   "vContrato": 1,
   "indPag": 1,
   "vAdiant": 1,
   "indAntecipaAdiant": 1,
   "infPrazo": {
    "nParcela": 1,
    "dVenc": 1,
    "vParcela": 1
   },
   "tpAntecip": 1,
   "infBanc": {
    "codBanco": 1,
    "codAgencia": 1,
    "CNPJIPEF": 1,
    "PIX": 1
   }
  }
 }
};
