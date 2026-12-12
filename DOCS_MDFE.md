# MDF-e (Manifesto Eletrônico de Documentos Fiscais)

O pacote `@nfewizard/mdfe` cobre o MDF-e modelo 58 (MOC 3.00b, schemas `PL_MDFe_300b_NT012025_1.05`): autorização nos quatro modais, consultas, eventos, contingência off-line, QR Code e distribuição DFe. O DAMDFE (PDF) é gerado pelo pacote `@nfewizard/danfe`.

Exemplo executável: [examples/MDFe](examples/MDFe).

## Inicialização

```typescript
import { MDFEWizard } from '@nfewizard/mdfe';

const mdfe = new MDFEWizard();
await mdfe.NFE_LoadEnvironment({ config });
```

O `config` é o mesmo da NF-e/CT-e (certificado em `dfe.pathCertificado`/`dfe.senhaCertificado`, ambiente em `nfe.ambiente`: 1 produção, 2 homologação). Como todos os serviços são da SVRS (Ambiente Nacional), a UF de `dfe.UF` **não** altera a URL.

## Operações do `MDFEWizard`

| Método | O que faz |
|---|---|
| `MDFE_ConsultaStatusServico()` | Status do serviço (cStat 107 = em operação) |
| `MDFE_ConsultaProtocolo(chMDFe)` | Situação do MDF-e, protocolo e eventos |
| `MDFE_ConsultaNaoEncerrados({ CNPJ \| CPF })` | MDF-e do emitente ainda não encerrados (cStat 111 = há; 112 = nenhum) |
| `MDFE_Autorizacao({ MDFe })` | Monta, assina, valida e transmite (síncrono, GZip + Base64). Aceita um MDF-e ou um array |
| `MDFE_GerarXml({ MDFe })` | Monta e assina sem transmitir (contingência) |
| `MDFE_TransmitirContingencia({ MDFe })` | Transmite um MDF-e emitido com `tpEmis=2` |
| `MDFE_Cancelamento` | Evento 110111 |
| `MDFE_Encerramento` | Evento 110112 |
| `MDFE_InclusaoCondutor` | Evento 110114 |
| `MDFE_InclusaoDFe` | Evento 110115 |
| `MDFE_PagamentoOperacao` | Evento 110116 |
| `MDFE_ConfirmacaoServico` | Evento 110117 (autor = contratante: informe `CNPJ` ou `CPF`) |
| `MDFE_AlteracaoPagamento` | Evento 110118 |
| `MDFE_DistribuicaoDFe` / `...PorUltNSU` / `...PorNSU` | Distribuição DFe |

## Autorização

Informe os campos do leiaute em qualquer ordem: a lib os reposiciona conforme a sequência do schema. Ela calcula e preenche:

- chave de acesso, `Id`, `cDV` e `cMDF` (aleatório, quando não informado) e `verProc` (quando ausente);
- totais de documentos `qCTe`, `qNFe` e `qMDFe` (quando não informados);
- `infModal` (`versaoModal` e serialização), `infMDFeSupl` (QR Code) e assinatura.

O payload original não é alterado. Veja um MDF-e rodoviário completo em [examples/MDFe/index.ts](examples/MDFe/index.ts).

Validações feitas **antes** do envio (o XML não é transmitido se falharem):

- `ide.tpAmb` precisa coincidir com o ambiente configurado;
- `ide.modal` precisa ter o grupo `infModal` correspondente (`rodo`, `aereo`, `aquav` ou `ferrov`) e nenhum de outro modal;
- `tpEmis=3` exige `infSolicNFF`, que só pode existir nesse caso;
- CNPJ/CPF do emitente (CNPJ alfanumérico aceito);
- XSD do MDF-e e XSD do modal (o `infModal` é `xs:any` no schema principal, por isso é validado à parte).

### Retorno

```typescript
const retorno = await mdfe.MDFE_Autorizacao({ MDFe });
// retorno.success   -> true quando todos foram autorizados (cStat 100)
// retorno.xMotivo   -> [{ chMDFe, cStat, xMotivo }]
// retorno.xmls[i]   -> { MDFe, protMDFe, xmlAssinado, xmlProc }
```

`xmlProc` é o `mdfeProc` (MDF-e + protocolo), pronto para arquivar. Rejeições da SEFAZ lançam erro com o `cStat` e o `xMotivo`.

## Eventos

Todos recebem `{ evento: { chMDFe, detEvento } }` (ou um array de eventos). `nSeqEvento` (padrão 1), `dhEvento` e `cOrgao` (padrão: UF da chave) são preenchidos pela lib. O `descEvento` é fixo por tipo e também é preenchido pela lib.

```typescript
await mdfe.MDFE_Encerramento({
    evento: { chMDFe, detEvento: { nProt, dtEnc: '2025-01-16', cUF: 41, cMun: '4106902' } },
});

await mdfe.MDFE_Cancelamento({
    evento: { chMDFe, detEvento: { nProt, xJust: 'Justificativa com ao menos 15 caracteres' } },
});

await mdfe.MDFE_InclusaoCondutor({
    evento: { chMDFe, nSeqEvento: 1, detEvento: { condutor: { xNome: 'MARIA SOUZA', CPF: '12345678909' } } },
});
```

Regras validadas localmente: `xJust` com no mínimo 15 caracteres, encerramento só com `nSeqEvento=1`, CPF do condutor, e no pagamento da operação a soma dos componentes (`vContrato`), as parcelas (`vParcela` + `vAdiant`), `indPag` x `infPrazo` e vencimento. A parte específica de cada evento (`detEvento`, `xs:any` no schema principal) é validada contra o XSD próprio.

O retorno traz `success`, `xMotivos` e `response[i].xmlProc` (`procEventoMDFe`, evento + retorno).

## Consultas e distribuição DFe

```typescript
await mdfe.MDFE_ConsultaProtocolo(chMDFe);
await mdfe.MDFE_ConsultaNaoEncerrados({ CNPJ: '99999999999999' });

await mdfe.MDFE_DistribuicaoDFePorUltNSU({ CNPJ: '99999999999999', distNSU: { ultNSU: 0 } });
await mdfe.MDFE_DistribuicaoDFePorNSU({ CNPJ: '99999999999999', consNSU: { NSU: '000000000000123' } });
```

Na distribuição, o NSU é completado para 15 dígitos. Com `dfe.baixarXMLDistribuicao` ligado, cada `docZip` é descompactado e salvo em `dfe.pathXMLDistribuicao` (`<chave>-proc-<NSU>.xml` e `<chave>-event-<tpEvento>-<NSU>.xml`). O retorno traz `filesList` e `documentos` (`{ nsu, tipo, chMDFe, schema, xml }`).

## Contingência

| tpEmis | Situação | Como |
|---|---|---|
| 1 | Normal | `MDFE_Autorizacao` |
| 2 | Contingência off-line | `MDFE_GerarXml` (o QR Code já sai com `sign`, RSA-SHA1 da chave) e, depois, `MDFE_TransmitirContingencia` |
| 3 | NFF | exige `infSolicNFF` |

Em `MDFE_TransmitirContingencia`, `ide.cMDF` (ou `infMDFe.Id`) é obrigatório, para a chave transmitida ser a mesma impressa no DAMDFE. Guarde o `cMDF` gerado em `MDFE_GerarXml` e reenvie-o. A transmissão precisa ocorrer em até **168 horas** da emissão; passado o prazo, a lib recusa.

```typescript
const [emitido] = await mdfe.MDFE_GerarXml({ MDFe: { /* ide.tpEmis = 2, ide.cMDF = '12345678' */ } });
// imprima o DAMDFE com emitido.qrCodMDFe e, em até 168 h:
await mdfe.MDFE_TransmitirContingencia({ MDFe: { /* mesmo MDF-e */ } });
```

## DAMDFE

```typescript
import { MDFE_GerarDamdfe } from '@nfewizard/danfe';

const { MDFe, protMDFe, xmlProc } = retorno.xmls[0];
await MDFE_GerarDamdfe({ data: { MDFe, protMDFe }, chave: protMDFe!.infProt.chMDFe, outputPath: './damdfe.pdf' });
// ou, a partir do XML autorizado:
await MDFE_GerarDamdfe({ xml: xmlProc!, outputPath: './damdfe.pdf' });
```

O DAMDFE traz código de barras, QR Code, protocolo e quadro do modal, e avisa em homologação (`EMITIDO EM AMBIENTE DE HOMOLOGAÇÃO - SEM VALOR FISCAL`), em contingência e quando não há protocolo.

## Endpoints e schemas

`packages/shared/src/config/MDFeServicosUrl.json` traz os endereços da SVRS (produção e homologação). Os XSD oficiais ficam em `packages/shared/resources/schemas/mdfe`.

⚠️ Os WSDL da SVRS exigem certificado de cliente, então as `action` SOAP (`http://www.portalfiscal.inf.br/mdfe/wsdl/<Serviço>/<operação>`) e o envelope da distribuição foram inferidos do MOC. **Valide em homologação antes de usar em produção.**
