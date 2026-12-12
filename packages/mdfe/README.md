# @nfewizard/mdfe

Biblioteca Node.js para **MDF-e** — Manifesto Eletrônico de Documentos Fiscais (modelo 58, MOC 3.00b,
schemas `PL_MDFe_300b_NT012025_1.05`).

Todos os serviços do MDF-e são atendidos pela **SVRS (Ambiente Nacional)**: não há resolução de URL por UF.

## Instalação

```bash
npm install @nfewizard/mdfe @nfewizard/types
# DAMDFE (opcional)
npm install @nfewizard/danfe
```

## Uso

```typescript
import { MDFEWizard } from '@nfewizard/mdfe';

const mdfe = new MDFEWizard();
await mdfe.NFE_LoadEnvironment({ config });

await mdfe.MDFE_ConsultaStatusServico();

const retorno = await mdfe.MDFE_Autorizacao({
    MDFe: {
        infMDFe: {
            ide: { cUF: 41, tpAmb: 2, tpEmit: 1, tpTransp: 1, serie: 1, nMDF: 1, modal: 1, dhEmi: '2025-01-15T10:00:00-03:00', tpEmis: 1, procEmi: 0, verProc: '1.0.0', UFIni: 'PR', UFFim: 'SP', infMunCarrega: [{ cMunCarrega: '4106902', xMunCarrega: 'CURITIBA' }] },
            emit: { /* CNPJ, IE, xNome, enderEmit */ },
            infModal: { rodo: { /* veicTracao, infANTT... */ } },
            infDoc: { infMunDescarga: [{ cMunDescarga: '3550308', xMunDescarga: 'SAO PAULO', infNFe: [{ chNFe: '...' }] }] },
            tot: { vCarga: '1500.00', cUnid: '01', qCarga: '500.0000' },
        },
    },
});

// Encerramento e cancelamento
await mdfe.MDFE_Encerramento({ evento: { chMDFe, detEvento: { nProt, dtEnc: '2025-01-16', cUF: 41, cMun: '4106902' } } });
await mdfe.MDFE_Cancelamento({ evento: { chMDFe, detEvento: { nProt, xJust: 'Justificativa com ao menos 15 caracteres' } } });
```

> Documentação completa (configuração, eventos, contingência e retornos): [DOCS_MDFE.md](../../DOCS_MDFE.md).
> Exemplo executável: [examples/MDFe](../../examples/MDFe).

### Configuração

O `config` é o mesmo da NF-e/CT-e. O ambiente vem de `nfe.ambiente` (1 produção, 2 homologação); a UF de `dfe.UF` não altera a URL, pois o MDF-e usa a SVRS.

```typescript
const config = {
    dfe: { pathCertificado: './certificado.pfx', senhaCertificado: 'senha', UF: 'PR', CPFCNPJ: '99999999999999' },
    nfe: { ambiente: 2, versaoDF: '4.00', idCSC: 1, tokenCSC: '' },
    lib: { useForSchemaValidation: 'validateSchemaJsBased' },
};
```

### Retorno da autorização

```typescript
retorno.success;           // true quando todos foram autorizados (cStat 100)
retorno.xmls[0].protMDFe;  // protocolo de autorização
retorno.xmls[0].xmlProc;   // mdfeProc (MDF-e + protocolo), pronto para arquivar
```

Rejeições da SEFAZ lançam erro com o `cStat` e o `xMotivo`.

Os campos podem ser informados em qualquer ordem: a lib os reposiciona conforme a sequência do schema.
Chave de acesso, `cDV`, `cMDF`, `verProc`, totais de documentos (`qCTe`/`qNFe`/`qMDFe`), `infMDFeSupl` (QR Code),
Id e assinatura são calculados pela lib. O payload original não é alterado.

## Características

- ✅ **Autorização síncrona** (GZip + Base64) para os modais **rodoviário, aéreo, aquaviário e ferroviário**, validando o MDF-e e o modal (`infModal`) contra os XSD oficiais
- ✅ **Chave de acesso** com módulo 11, inclusive **CNPJ alfanumérico**; emitente por CNPJ ou CPF
- ✅ **QR Code** da consulta pública e **contingência off-line** (`tpEmis=2`, QR Code com `sign` RSA-SHA1; `MDFE_GerarXml` + `MDFE_TransmitirContingencia`, prazo de 168 h)
- ✅ **Consultas**: status do serviço, situação por chave e MDF-e não encerrados (por CNPJ/CPF)
- ✅ **Eventos**: `MDFE_Cancelamento` (110111), `MDFE_Encerramento` (110112), `MDFE_InclusaoCondutor` (110114), `MDFE_InclusaoDFe` (110115), `MDFE_PagamentoOperacao` (110116), `MDFE_ConfirmacaoServico` (110117) e `MDFE_AlteracaoPagamento` (110118), com validação local e do XSD de cada evento
- ✅ **Distribuição DFe**: `MDFE_DistribuicaoDFe`, `MDFE_DistribuicaoDFePorUltNSU` e `MDFE_DistribuicaoDFePorNSU`, com descompactação dos `docZip`
- ✅ **DAMDFE** via `@nfewizard/danfe` (`MDFE_GerarDamdfe`)

## DAMDFE

```typescript
import { MDFE_GerarDamdfe } from '@nfewizard/danfe';

const { MDFe, protMDFe, xmlProc } = retorno.xmls[0];
await MDFE_GerarDamdfe({ data: { MDFe, protMDFe }, chave: protMDFe!.infProt.chMDFe, outputPath: './damdfe.pdf' });
// ou, a partir do XML autorizado:
await MDFE_GerarDamdfe({ xml: xmlProc!, outputPath: './damdfe.pdf' });
```

## Observações

- Os endereços e a estrutura SOAP (SOAP 1.2, corpo `mdfeDadosMsg`, sem cabeçalho) seguem o MOC. Os WSDL da SVRS exigem
  certificado de cliente, então as `action` SOAP foram inferidas do padrão `http://www.portalfiscal.inf.br/mdfe/wsdl/<Serviço>/<operação>`.
  Valide em homologação antes de usar em produção.
- A validação de schema usa o validador Java por padrão; use `lib.useForSchemaValidation: 'validateSchemaJsBased'` para a validação em JS.

## Licença

GPL-3.0
