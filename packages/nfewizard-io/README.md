# NFeWizard-io 🪄

## 🛠️ Lib atualizada com NT 2025.002 v.1.60 - Reforma Tributária

---

## 📦 Pacote de Operações NFe

Este é o pacote principal do ecossistema **NFeWizard**, responsável pelas **operações de NFe (Nota Fiscal Eletrônica - Modelo 55)**.

A partir da versão 1.0.0, o NFeWizard foi modularizado em 7 pacotes independentes:

| Pacote | Descrição | Tamanho |
|--------|-----------|---------|
| `nfewizard-io` | ✅ **Operações NFe** (este pacote) | 511.2 KB |
| `@nfewizard/nfce` | Operações NFCe + Cancelamento | 997.7 KB |
| `@nfewizard/nfse` | Operações NFSe | 578.0 KB |
| `@nfewizard/danfe` | Geração de DANFE (NFe e NFCe) | 2.31 MB |
| `@nfewizard/cte` | Operações CTe | 801.9 KB |
| `@nfewizard/types` | Tipos TypeScript | 542.4 KB |
| `@nfewizard/shared` | Utilitários compartilhados | 4.03 MB |

---

## 🚀 Instalação

```bash
npm install nfewizard-io
```

---

## 🎯 Sobre Este Pacote

Este pacote fornece métodos para operações de NFe, incluindo:

- ✅ **Autorização (Emissão de NFe)**: Submissão de Notas Fiscais Eletrônicas para autorização. Aceita tanto o **objeto tipado `NFe`** quanto uma **string XML** (com ou sem o envelope `<enviNFe>`)
- ✅ **Geração do XML sem transmitir (`NFE_GerarXml`)**: Monta e assina o XML da NFe com a mesma lógica da autorização, sem enviar à SEFAZ. Útil para prévia do DANFE, validação do schema, gravação do XML antes do envio e contingência
- ✅ **Distribuição DFe**: Consulta e Download de documentos fiscais eletrônicos
- ✅ **Consulta de Protocolo**: Verificação da situação da NFe na SEFAZ
- ✅ **Inutilização**: Inutilização de números de NFe não utilizados
- ✅ **Consulta de Status**: Monitoramento do status dos serviços da SEFAZ
- ✅ **Recepção de Eventos**:
  - Cancelamento de NFe
  - Carta de Correção
  - Ciência da Operação
  - Confirmação da Operação
  - Desconhecimento da Operação
  - EPEC (Evento Prévio de Emissão em Contingência)
  - Operação Não Realizada
- ✅ **Validação de Schema XSD (`NFE_SchemaValidate`)**: Valida qualquer XML fiscal contra o schema XSD oficial da SEFAZ, com relatório humanizado e `console.table` integrado

> **⚠️ Importante**: 
> - Para **DANFE** (geração de PDF), instale separadamente: `npm install @nfewizard/danfe`
> - Para **NFCe**, use o pacote: `npm install @nfewizard/nfce`
> - Para **CTe**, use o pacote: `npm install @nfewizard/cte`
> - Para **NFSe**, use o pacote: `npm install @nfewizard/nfse`

---

## 💡 Exemplo de Uso

```typescript
import NFeWizard from 'nfewizard-io';

// Instanciar
const nfeWizard = new NFeWizard();

// Inicializar
await nfeWizard.NFE_LoadEnvironment({
    config: {
        dfe: {
            baixarXMLDistribuicao: true,
            pathXMLDistribuicao: "tmp/DistribuicaoDFe",
            armazenarXMLAutorizacao: true,
            pathXMLAutorizacao: "tmp/Autorizacao",
            armazenarXMLRetorno: true,
            pathXMLRetorno: "tmp/RequestLogs",
            armazenarXMLConsulta: true,
            pathXMLConsulta: "tmp/RequestLogs",
            armazenarXMLConsultaComTagSoap: false,
            armazenarRetornoEmJSON: false,
            pathRetornoEmJSON: "tmp/DistribuicaoDFe",

            pathCertificado: "certificado.pfx",
            senhaCertificado: "1234",
            UF: "SP",
            CPFCNPJ: "99999999999999",
        },
        nfe: {
            ambiente: 2,
            versaoDF: "4.00",
            idCSC: 1,
            tokenCSC: '99999999-9999-9999-9999-999999999999'
        },
        email: {
            host: 'mail.provider.com.br',
            port: 465,
            secure: true, 
            auth: {
                user: 'nfe.example@email.com.br',
                pass: '123456' 
            },
            emailParams: {
                from: 'Company <noreply.company@email.com>',
                to: 'customer.name@email.com.br',
            }
        },
        lib: {
            connection: {
                timeout: 30000,
            },
            log: {
                exibirLogNoConsole: true,
                armazenarLogs: true,
                pathLogs: 'tmp/Logs'
            },
            useOpenSSL: false,
            useForSchemaValidation: 'validateSchemaJsBased',
        }
    }
});

// Exemplo de Distribuição DFe por Chave
const chaveNFe: DFePorChaveNFe = {
    cUFAutor: 35,
    CNPJ: '99999999999999',
    consChNFe: {
        chNFe: '00000000000000000000000000000000000000000000'
    },
}

await nfeWizard.NFE_DistribuicaoDFePorChave(chaveNFe);
```

### Nomes dos arquivos salvos na Distribuição DFe

Com `baixarXMLDistribuicao` habilitado, cada `docZip` é salvo com nome único para evitar sobrescrita quando existirem múltiplos documentos para a mesma chave no mesmo lote.

- Resumo (`resNFe`): `<chave>-res-<nsu>.xml`
- Documento processado (`nfeProc`): `<chave>-proc-<nsu>.xml`
- Evento (`procEventoNFe`): `<chave>-event-<tpEvento>-<nsu>.xml`

Exemplo:

```text
3525...1234-res-000000000000101.xml
3525...1234-proc-000000000000102.xml
3525...1234-event-110110-000000000000103.xml
```

---

## 🚧 Requisitos

### JDK (Opcional)
Para algumas funções, o JDK é necessário. Caso esteja rodando em ambientes sem suporte ao JDK (Vercel, etc.), configure:

```typescript
lib: {
    useForSchemaValidation: 'validateSchemaJsBased'
}
```

### Exemplo CJS (CommonJS)

```typescript
const NFeWizard = require('nfewizard-io').default;
```

### Serverless Framework

Marque como dependência externa no `.yml`:

```yml
build:
  esbuild:
    bundle: true
    minify: true
    sourcemap: true
    target: 'node20'
    format: 'cjs'
    external:
      - better-sqlite3
      - mysql
      - mysql2
      - oracledb
      - tedious
      - sqlite3
      - pg-query-stream
      - nfewizard-io
```

---

## 📖 Documentação

- **Documentação completa**: [NFeWizard-io - Docs](https://nfewizard-org.github.io/)
- **Guia de Migração v1.0.0**: [BREAKING_CHANGES.md](../../BREAKING_CHANGES.md)
- **Exemplos de Uso**: Pasta [examples/](../../examples/)
  - [Exemplos de NFe](../../examples/NFe/)
  - [Guia de Build](../../examples/BUILD.md)
  - [Instalação Local para Testes](../../examples/INSTALACAO_LOCAL.md)
- **CTe**: [Documentação CTe](../../DOCS_CTE.md)

---

## 🔄 Versão 1.0.0 - Modularização

### 🎉 Principais Mudanças

- ✅ **NFe**: API 100% compatível (sem breaking changes nas operações)
- ⚠️ **DANFE**: Removido deste pacote - use `@nfewizard/danfe`
- ⚠️ **NFCe**: Movido para `@nfewizard/nfce`
- ⚠️ **CTe**: Movido para `@nfewizard/cte`
- 🆕 **NFSe**: Novo pacote `@nfewizard/nfse` (em testes)
- 📉 **Redução de bundle**: Até 77% menor (4.37 MB vs 19.1 MB)
- ✅ **NT 2025.002 v.130**: Suporte completo à Reforma Tributária

📋 **[Consulte o Guia Completo de Migração](../../BREAKING_CHANGES.md)**

---

## ✨ Novidades recentes (pós 1.0.0)

### NT 2026.005 — Simples Nacional na Reforma Tributária (NF-e e NFC-e)

`NFE_Autorizacao`, `NFCE_Autorizacao` e `NFE_GerarXml` aceitam os campos da NT 2026.005 v1.00, validados pelo Pacote de Liberação 010h:

| Campo | Onde | Quando informar |
|---|---|---|
| `tpRegimeIBSCBS` (C21a) | `emit` | `1`: optante do Simples (CRT 1 ou 2) no regime regular do IBS/CBS. `2`, `3` ou `4`: CRT 3 com opção pelo Simples pendente |
| `cAtivSN` (I17d) | `det[].prod` | Em todos os itens de optantes do Simples (CRT 1 ou 2) e de CRT 3 com `tpRegimeIBSCBS` 2, 3 ou 4 |
| `gTribSN` (UB115a) | `det[].imposto.IBSCBS` | Só fora do regime regular. CRT 1, ou `tpRegimeIBSCBS` 2: `gIBSSN` e `gCBSSN`. CRT 2, ou `tpRegimeIBSCBS` 3: só `gCBSSN`. Não informar com CST 620 (monofásico) |
| `gTribSN` (W59h) | `total.IBSCBSTot` | Sempre que algum item tiver `gTribSN`, com a soma dos `vIBSSN` e `vCBSSN` dos itens |

```typescript
emit: { /* ... */ IE: '9012345678', CRT: 1 },
det: [{
    prod: { /* ... */ indTot: 1, cAtivSN: '01' },
    imposto: {
        /* ICMS, PIS, COFINS ... */
        IBSCBS: {
            CST: '000',
            cClassTrib: '000001',
            gTribSN: {
                gIBSSN: { pIBSSN: '2.0000', vIBSSN: '2.00' },
                gCBSSN: { pCBSSN: '5.0000', vCBSSN: '5.00' },
            },
        },
    },
}],
total: {
    ICMSTot: { /* ... */ },
    IBSCBSTot: { vBCIBSCBS: '100.00', gTribSN: { vIBSSN: '2.00', vCBSSN: '5.00' } },
},
```

> O XML é gerado na ordem das chaves do objeto, mas a lib move esses quatro campos para a posição do leiaute. Dá para acrescentá-los no fim de um objeto que já existe.

O evento **412140 – Tributação do Simples Nacional** é gerado pelo fisco e chega pela consulta por chave e pela Distribuição DF-e (arquivo `{chave}-event-412140-{nsu}`). O tipo `DetEventoTributacaoSimplesNacional` descreve o `detEvento` desse retorno.

### NFE_ConsultaCadastro — Consulta Cadastro de Contribuintes (CNPJ/CPF/IE)

Consulta os dados cadastrais de um contribuinte (razão social, situação cadastral, IE, endereço, indicadores de credenciamento em NF-e/CT-e, etc.) diretamente no webservice `CadConsultaCadastro4` da SEFAZ, informando CNPJ, CPF ou Inscrição Estadual:

```typescript
// Por CNPJ (usa a UF configurada em dfe.UF quando `uf` é omitida)
const resultado = await nfeWizard.NFE_ConsultaCadastro({ cnpj: '99999999999999' });

// Por IE, consultando explicitamente outra UF
const resultado2 = await nfeWizard.NFE_ConsultaCadastro({ uf: 'SP', ie: '123456789012' });

// resultado.infCad — dados cadastrais retornados pela SEFAZ (xNome, cSit, ender, etc.)
```

> Deve ser informado exatamente um dos campos `cnpj`, `cpf` ou `ie`. A disponibilidade e os dados retornados dependem da SEFAZ de cada UF.

### Autorização aceita XML string

`NFE_Autorizacao` agora aceita diretamente uma string XML (além do objeto tipado), tanto com o envelope `<enviNFe>` quanto apenas com o elemento `<NFe>`:

```typescript
// Objeto tipado (comportamento original — mantido)
await nfeWizard.NFE_Autorizacao(nfeObject);

// String XML completa (com enviNFe)
const xmlComEnvelope = '<enviNFe versao="4.00" ...>...</enviNFe>';
await nfeWizard.NFE_Autorizacao(xmlComEnvelope);

// String XML sem envelope (a lib adiciona <enviNFe> automaticamente)
const xmlSemEnvelope = '<NFe xmlns="http://www.portalfiscal.inf.br/nfe">...</NFe>';
await nfeWizard.NFE_Autorizacao(xmlSemEnvelope);
```

### NFE_GerarXml — XML assinado sem transmitir

Monta e assina o XML da NFe com a mesma lógica do `NFE_Autorizacao` (chave de acesso, cDV, hashCSRT, nItem, CPF/CNPJ e assinatura), mas **não valida o schema, não chama o webservice e não grava arquivos**. Aceita os mesmos dados do `NFE_Autorizacao`: o objeto tipado `NFe` ou uma string XML.

```typescript
const { xmlEnviNFe, nfes } = await nfeWizard.NFE_GerarXml(nfeObject);

// xmlEnviNFe — envelope <enviNFe> completo, igual ao que seria transmitido
// nfes       — uma entrada por NF-e do lote: { chNFe, xmlAssinado }

// Valide o XML como ele será enviado
await nfeWizard.NFE_SchemaValidate(xmlEnviNFe, 'NFEAutorizacao');

// Guarde o XML assinado antes do envio (auditoria ou recuperação após timeout)
fs.writeFileSync(`NFe-${nfes[0].chNFe}.xml`, nfes[0].xmlAssinado);

// Transmita depois: a chave de acesso é preservada
await nfeWizard.NFE_Autorizacao(xmlEnviNFe);
```

**Prévia do DANFE**, sem protocolo de autorização e sem valor fiscal. Em produção (`tpAmb=1`), o DANFE sai com o aviso "NF-E NÃO ENVIADA PARA SEFAZ":

```typescript
import { NFE_GerarDanfe } from '@nfewizard/danfe';

await NFE_GerarDanfe({
    data: nfes[0].xmlAssinado,
    chave: nfes[0].chNFe,
    outputPath: './previa-danfe.pdf',
});
```

**Contingência EPEC (`tpEmis=4`) e FS-DA (`tpEmis=5`)**: gere o XML com `dhCont` e `xJust` preenchidos.

- **EPEC**: registre em seguida o evento com `NFE_EventoPrevioDeEmissaoEmContingencia`, usando o `chNFe` gerado e os mesmos dados da nota (`dhEmi`, `tpNF`, `IE`, destinatário, `vNF`, `vICMS` e `vST`). Imprima o DANFE e libere a mercadoria só depois que o EPEC for autorizado.
- **FS-DA**: imprima o DANFE em formulário de segurança.

Quando a SEFAZ autorizadora voltar, transmita o mesmo `xmlEnviNFe`, sem alterar a nota, com `NFE_TransmitirContingencia(xmlEnviNFe)`.

**Contingência SVC-AN (`tpEmis=6`) e SVC-RS (`tpEmis=7`)**: preencha `dhCont` e `xJust` e transmita com `NFE_Autorizacao`. A nota vai direto para a SEFAZ Virtual de Contingência, em vez da UF do emitente. Confira no Portal Nacional da NF-e qual SVC atende a sua UF e se ela está ativa, e não misture `tpEmis` diferentes no mesmo lote. Os demais serviços (status, consulta de protocolo e eventos) continuam na UF do emitente.

> - Se o envio falhar por timeout, consulte a chave com `NFE_ConsultaProtocolo(chNFe)` antes de reenviar, para não receber a rejeição 204 (duplicidade de NF-e).
> - Gerar o XML não reserva o número na SEFAZ. Se o número for abandonado, inutilize-o com `NFE_Inutilizacao`.
> - O DANFE da NF-e gerado pelo `@nfewizard/danfe` ainda não imprime as informações de contingência (tipo de emissão, `dhCont` e `xJust`).

### NFE_SchemaValidate — Validação de Schema XSD

Novo método que valida qualquer XML fiscal contra o schema XSD oficial, retornando um relatório detalhado com erros humanizados:

```typescript
import NFeWizard, { SchemaValidationResult } from 'nfewizard-io';

const result: SchemaValidationResult = await nfeWizard.NFE_SchemaValidate(
    xmlString,
    'NFeAutorizacao',           // SchemaValidateMethod
    // 'validateSchemaJsBased'  // validador opcional — usa config da lib se omitido
);

// result.success   — boolean
// result.message   — resumo humanizado
// result.errors[]  — lista de SchemaValidationIssue com: raw, humanized, element, line, column, expected
// result.report    — string multilinha estilo SEFAZ-RS (já impressa automaticamente)
// result.tableRows — prontos para console.table (já exibido automaticamente)
// result.schema    — nome do arquivo XSD utilizado
```

**Métodos (`SchemaValidateMethod`) disponíveis:**

| Valor | Schema XSD |
|-------|-----------|
| `'NFeAutorizacao'` / `'NFEAutorizacao'` | `enviNFe_v4.00.xsd` |
| `'NFEStatusServico'` | `consStatServ_v4.00.xsd` |
| `'NFEConsultaProtocolo'` | `consSitNFe_v4.00.xsd` |
| `'NfeConsultaCadastro'` | `consCad_v2.00.xsd` |
| `'RecepcaoEvento'` | `envEvento_v1.00.xsd` |
| `'NFeDistribuicaoDFe'` | `distDFeInt_v1.01.xsd` |
| `'NFEInutilizacao'` | `inutNFe_v4.00.xsd` |
| `'NFERetAutorizacao'` | `consReciNFe_v4.00.xsd` |
| `'CTeDistribuicaoDFe'` | `cte/distDFeInt_v1.00.xsd` |
| `'NFSe_Autorizacao'` | `nfse/DPS_v1.01.xsd` |
| `'NFSe_Consulta'` / `'NFSe_Distribuicao'` | `nfse/NFSe_v1.01.xsd` |
| `'NFSe_Eventos'` | `nfse/pedRegEvento_v1.01.xsd` |

> **Nota**: para `NFeAutorizacao`/`NFEAutorizacao`, se o XML passado começar com `<NFe>`, o envelope `<enviNFe versao="4.00">` é adicionado automaticamente antes da validação.

**Tratamento de erro:**

```typescript
try {
    await nfeWizard.NFE_SchemaValidate(xml, 'NFeAutorizacao');
} catch (err: any) {
    // err.message  — mensagem resumida
    // err.errors   — SchemaValidationIssue[]
    // err.report   — relatório completo
    // err.tableRows — linhas para console.table
}
```

### NT 2025.002-RTC — Atualização da Data de Previsão de Entrega (evento 112150)

`NFE_AtualizacaoDataPrevisaoEntrega` registra o evento **112150** para a NF-e modelo 55: o emitente atualiza a data de previsão de entrega (`ide/dPrevEntrega`, B10a) depois da autorização, e o débito sai do mês previsto inicialmente na apuração assistida do IBS/CBS. Use quando a entrega continua prevista e só a data muda; se o fornecimento não será realizado, o evento é outro (112140).

**Roteamento:** o 112150 é autorizado exclusivamente na **SVRS**, não na SEFAZ da UF da nota. A lib envia o evento ao Registro de Eventos da SVRS (homologação e produção) sozinha, inclusive quando ele vai junto com eventos da UF no mesmo `NFE_RecepcaoEvento`.

```typescript
await nfeWizard.NFE_AtualizacaoDataPrevisaoEntrega({
    idLote: 1,
    evento: [{
        cOrgao: 41, tpAmb: 2, CNPJ: '12345678000195', chNFe: '41261112345678000195550010000034041833418270',
        dhEvento: '2026-12-03T10:00:00-03:00', tpEvento: '112150', nSeqEvento: 1, verEvento: '1.00',
        detEvento: {
            descEvento: 'Atualização da Data de Previsão de Entrega', cOrgaoAutor: 41, tpAutor: 1,
            verAplic: '1.0.0', dPrevEntrega: '2026-12-20',
        },
    }],
});
```

- `dPrevEntrega` no formato `AAAA-MM-DD`; `tpAutor` é sempre `1` (emitente).
- O `e112150_v1.00.xsd` é o oficial do Pacote de Liberação 010i v1.02.
- Na emissão, `ide.dPrevEntrega` já existe nos tipos. As rejeições B10a-10 a B10a-50 (por exemplo, proibido na NFC-e e com `modFrete` 1, 4 ou 9) são aplicadas pela SEFAZ.

### NT 2026.011 — Eventos RTC, onda 1 (211122, 211134, 412150 e 412154)

A NT 2026.011 v1.01 (dezembro/2026; a v1.01 ajustou as regras 2P21-70 e P23-10) consolida os eventos RTC da Reforma Tributária. A **onda 1** entra em homologação em 11/01/2027 e em produção em **18/01/2027**, só para a NF-e modelo 55 (na NFC-e, rejeição 491). A lib ganha os quatro eventos, também aceitos pelo `NFE_RecepcaoEvento` genérico, e a NT orienta enviar **1 evento RTC por requisição** (sem lote):

| Evento | Método | Autor | Autorizador |
|--------|--------|-------|-------------|
| 211122 — Apropriação de Crédito de CBS (devolução de venda anterior a março/2027 — regra 2P21-70 v1.01) | `NFE_ApropriacaoCreditoCBSDevolucao` | Emitente (tpNF=0) ou destinatário (tpNF=1) | **Ambiente Nacional** |
| 211134 — Aceite de crédito na apuração por emissão de nota de débito | `NFE_AceiteCreditoNotaDebito` | Destinatário | SVRS |
| 412150 — Apresentação para Desembaraço Fiscal em área incentivada | `NFE_ApresentacaoDesembaracoAreaIncentivada` | Fisco (AC, AM, AP, RO, RR) | SVRS |
| 412154 — Conclusão do Desembaraço Fiscal em área incentivada | `NFE_ConclusaoDesembaracoAreaIncentivada` | Fisco (AC, AM, AP, RO, RR) | SVRS |

**Roteamento:** o 211122 é o único evento RTC autorizado no Ambiente Nacional (a lib envia com órgão 91); os demais vão ao Registro de Eventos da SVRS, não à SEFAZ da UF da nota — inclusive quando misturados com eventos da UF no mesmo `NFE_RecepcaoEvento`.

```typescript
await nfeWizard.NFE_ApropriacaoCreditoCBSDevolucao({
    idLote: 1,
    evento: [{
        cOrgao: 41, tpAmb: 2, CNPJ: '12345678000195', chNFe: '41261112345678000195550010000034041833418270',
        dhEvento: '2027-01-18T10:00:00-03:00', tpEvento: '211122', nSeqEvento: 1, verEvento: '1.00',
        detEvento: {
            descEvento: 'Solicitação de Apropriação de Crédito de CBS relativo a bens recebidos em devolução de vendas anteriores a janeiro/2027',
            cOrgaoAutor: 41, tpAutor: 1, verAplic: '1.0.0',
            gCreditoCBS: [{ nItem: 1, vCredCBS: '10.50' }],
        },
    }],
});
```

- No 211122, `nItem` é atributo do `gCreditoCBS` no XML: informe como campo comum que a lib grava como atributo. Só pode haver um 211122 ativo por NF-e (rejeição 825); para corrigir, cancele com o 110001 e reenvie. A nota referenciada na devolução/recusa deve ser anterior a março/2027 (ano-mês ≥ 2027-03, rejeição 1361); o `descEvento` literal da NT mantém “janeiro/2027”. O cancelamento do 211122 também vai ao Ambiente Nacional e o dos 412150/412154 à SVRS (regra P23-10 v1.01); o 211134 não é cancelável.
- No 211134, `tpAutor` é sempre `2` e `indAceitacao` é `0` (não aceite) ou `1` (aceite). Evento substitutivo, não passível de cancelamento.
- Os 412150/412154 são eventos do **Fisco** (`tpAutor` 5), gerados só pelas UF de área incentivada com certificado autorizado (rejeições 1366/1367); `xObs` é opcional (1 a 255 caracteres). Contribuinte não os emite — estão tipados para integradores do Fisco e para leitura completa do catálogo.
- Os `e211122/e211134/e412150/e412154_v1.00.xsd` foram montados a partir do leiaute da NT, no padrão dos demais schemas da lib, até a conferência com os arquivos oficiais do Pacote de Liberação nº 010i (NT 2025.002 v1.60 + NT 2026.011 v1.00). O `e110001_v1.00.xsd` atual ainda não enumera 211122/412150/412154 em `tpEventoAut`.
- Fora desta fatia: os eventos da onda 2 (homologação 08/03/2027, produção 05/04/2027) e as atualizações de campos/RV dos eventos existentes.

### NT 2025.002-RTC v1.60 — novos campos da NF-e e da NFC-e

Os schemas passam para o Pacote de Liberação 010i v1.02. Os campos novos são tipados em `@nfewizard/types` e a lib os coloca na posição do leiaute.

```ts
emit: { /* ... */ CRT: 3, gIdentificacaoAdicional: { CPFAdicional: '12345678909' } },
dest: { /* ... */ cCIBObra: '123456789012' },
det: [{
    prod: { /* ... */ nDPI: '202600000000012', indBemMovelUsado: 2 },
    imposto: { IBSCBS: { CST: '000', cClassTrib: '000001', gIBSCBS: { vBC: '100.00', gRedBC: { vRedBCIBS: '2.00' } /* ... */ } } },
    DFeReferenciado: [{ chaveAcesso, nItem: 1, indRefPerda: 3 }],   // várias só com tpNFDebito = '07'
    gPagAntecipado: { gRefNFe: [{ refNFe: chaveAntecipacao }] },   // substitui ide.gPagAntecipado
}],
```

- `ide.gPagAntecipado` continua aceito pelo schema, mas está `@deprecated`: a RV BC01-10 o veda em 2027 (homologação 29/03/2027, produção 26/04/2027). A lib não converte um formato no outro, então mova o grupo para o item.
- `total.IBSCBSTot.vBCIBSCBS` segue obrigatório no schema oficial do PL 010i, embora a NT trate o campo como facultativo (a RV W35-10 foi removida). Informe o valor.
- Fora desta versão: o DANFE não imprime os campos novos (a NT de impressão ainda não os prevê) e os eventos do PL 010i ficam para a NT específica de eventos.

### NT 2026.006 — Vinculação com a Transação de Pagamento (split payment)

A NT 2026.006 v1.01 cria, na NF-e e na NFC-e, o grupo `gPgtoVinc` (YC) e o evento **110300 – Vinculação Pagamento**, validados pelo Pacote de Liberação 010h. Em 2026 o preenchimento não é exigido em produção: os campos preparam o split payment previsto para 2027.

**Na emissão:** informe `gPgtoVinc` quando a transação de pagamento começar antes da nota, como um boleto ou um QR Code Pix dinâmico gerado antes da emissão. Vale para `NFE_Autorizacao`, `NFCE_Autorizacao` e `NFE_GerarXml`.

```typescript
pag: { detPag: [{ indPag: 1, tPag: '15', vPag: '100.00' }] },
gPgtoVinc: {
    gPgto: [
        { nPag: 1, idTransacao: 'BOLETO-0001', tpMeioPgto: '15', CNPJReceb: '11222333000181', CNPJBasePSP: '11222333' },
        { nPag: 2, idTransacao: 'PIX-0002', tpMeioPgto: '17', CNPJReceb: '11222333000181', CNPJBasePSP: '11222333' },
    ],
},
```

- `nPag` e `idTransacao` são atributos do `gPgto` no XML. A lib os grava assim, inclusive quando a nota chega como XML em string.
- A lib coloca o grupo entre `infIntermed` e `infAdic`, mesmo que ele esteja em outra posição no objeto.
- `tpMeioPgto` segue o Informe Técnico 2026.001: `15` boleto, `17` Pix QR Code, `18` TED, `20` Pix chave ou QR Code estático, `23` Pix automático e `24` TEF/booktransfer.
- O grupo não substitui o `pag` (YA) nem o `infIntermed` (YB).

**Depois da autorização:** `NFE_VinculacaoPagamento` envia o evento 110300 à SEFAZ autorizadora. Cada evento leva um único `gPgto`, sem `nPag`; para vincular outra transação, envie outro evento com o próximo `nSeqEvento`.

```typescript
await nfeWizard.NFE_VinculacaoPagamento({
    idLote: 1,
    evento: [{
        cOrgao: 41, tpAmb: 2, CNPJ: '12345678000195', chNFe: '41261112345678000195550010000034041833418270',
        dhEvento: '2026-11-17T11:00:00-03:00', tpEvento: '110300', nSeqEvento: 1, verEvento: '1.00',
        detEvento: {
            descEvento: 'Vinculação Pagamento', cOrgaoAutor: 41, tpAutor: 1, verAplic: '1.0.0',
            nProt: '141260000000001',
            gPgto: { idTransacao: 'PIX-0003', tpMeioPgto: '17', CNPJReceb: '11222333000181', CNPJBasePSP: '11222333' },
        },
    }],
});
```

O cancelamento usa o evento genérico **110001 – Cancelamento de Evento** (NT 2025.002), com o mesmo `nSeqEvento` e o protocolo do evento cancelado:

```typescript
await nfeWizard.NFE_CancelamentoEvento({
    idLote: 2,
    evento: [{
        cOrgao: 41, tpAmb: 2, CNPJ: '12345678000195', chNFe: '41261112345678000195550010000034041833418270',
        dhEvento: '2026-11-17T12:00:00-03:00', tpEvento: '110001', nSeqEvento: 1, verEvento: '1.00',
        detEvento: {
            descEvento: 'Cancelamento de Evento', cOrgaoAutor: 41, verAplic: '1.0.0',
            tpEventoAut: '110300', nProtEvento: '141260000000002',
        },
    }],
});
```

Na NFC-e, use `NFCE_VinculacaoPagamento` e `NFCE_CancelamentoEvento` do `@nfewizard/nfce`. Os dois eventos também podem ser enviados por `NFE_RecepcaoEvento`.

---

## ⚙️ Configuração TypeScript

### tsconfig.json recomendado

```json
{
  "compilerOptions": {
    "target": "es2020",
    "module": "nodenext",
    "outDir": "dist", 
    "esModuleInterop": true,
    "forceConsistentCasingInFileNames": true,
    "strict": true,
    "skipLibCheck": true,
    "sourceMap": true,
    "inlineSources": true,
    "inlineSourceMap": false,
    "declaration": true,
    "declarationMap": true,
    "moduleResolution": "nodenext"
  }
}
```

### Debug no VS Code (launch.json)

```json
{
    "version": "0.2.0",
    "configurations": [
        {
            "type": "node",
            "request": "launch",
            "name": "Debug NFe Wizard",
            "skipFiles": ["<node_internals>/**"],
            "program": "${workspaceFolder}/src/testes.ts",
            "runtimeExecutable": "${workspaceFolder}/node_modules/.bin/tsx",
            "runtimeArgs": [],
            "console": "integratedTerminal",
            "env": {
                "NODE_ENV": "development"
            },
            "sourceMaps": true,
            "restart": true,
            "protocol": "inspector",
            "outFiles": ["${workspaceFolder}/**/*.js"]
        }
    ]
}
```

---

## 📝 Observações

- **Certificado**: Implementado apenas em certificados A1
- **Node.js**: Testado com versões 16 ou superiores
- **UF**: Testado principalmente para São Paulo - reporte issues para outros estados

---

## 🐛 Reportando Issues

Ao abrir uma issue, inclua:

```markdown
## Parametrização
- UF: SP
- Certificado: A1
- Método: NFE_ConsultaStatusServico
- Status: ✅ Funcionando / ❌ Com erro

## Logs Relevantes
Inclua logs de: app.jsonl, error.jsonl, http.jsonl
```

```jsonl
{"context":"NFE_ConsultaProtocolo","error":{"message":"Rejeição: Consumo Indevido",...}
```

---

## 🤝 Contribua

- **Issues**: [GitHub Issues](https://github.com/Maurelima/nfewizard-io/issues)
- **Doações**: [GitHub Sponsors](https://github.com/sponsors/Maurelima)
- **Pix**: `944ce2f2-e90f-400a-a388-bb1fe6719e02` (Marco Lima)

### Outras formas de contribuir

- ⭐ Dar uma estrela no [GitHub](https://github.com/Maurelima/nfewizard-io)
- 🐛 Reportar bugs e sugerir melhorias
- 📝 Contribuir com código e documentação
- 📢 Compartilhar o projeto

---

## 👨‍💻 Criador

| [<img src="https://avatars.githubusercontent.com/u/59918400?s=400&u=3554ebcf0f75263637516867945ebd371e68da71&v=4" width="75px;"/>](https://github.com/Maurelima) |
| :---: |
| [Marco Lima](https://github.com/Maurelima) |

---

## 📄 Licença

Projetado com ♥ por [Marco Lima](https://github.com/Maurelima). Licenciado sob a [GPL-3.0](https://www.gnu.org/licenses/gpl-3.0.pt-br.html).
