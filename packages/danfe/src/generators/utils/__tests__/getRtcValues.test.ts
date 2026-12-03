// @ts-nocheck
import { aliquotaRtc, documentoTemRtc, getIssqn, getItemRtc, getLinhasIcmsOpcionais, getTotaisRtc } from '../getRtcValues';

const gIBSCBS = (comRed: boolean) => ({
    vBC: '100.00',
    gIBSUF: { pIBSUF: '0.1000', ...(comRed ? { gRed: { pRedAliq: 50, pAliqEfet: '0.0500' } } : {}), vIBSUF: '0.10' },
    gIBSMun: { pIBSMun: '0.0000', vIBSMun: '0.00' },
    gCBS: { pCBS: '0.9000', ...(comRed ? { gRed: { pRedAliq: 60, pAliqEfet: '0.3600' } } : {}), vCBS: '0.90' },
});

describe('DANFE RTC - NT 2026.010', () => {
    it('imprime a alíquota vigente quando não há gRed', () => {
        const rtc = getItemRtc({ IBSCBS: { CST: '000', cClassTrib: '000001', gIBSCBS: gIBSCBS(false) } });
        expect(rtc.pIBSUF).toBe('0.1000');
        expect(rtc.pIBSMun).toBe('0.0000');
        expect(rtc.pCBS).toBe('0.9000');
        expect(rtc.cClassTrib).toBe('000001');
        expect(rtc.vBC).toBe('100.00');
    });

    it('imprime pAliqEfet quando o grupo gRed é informado (redução ou compra governamental)', () => {
        const rtc = getItemRtc({ IBSCBS: { CST: '200', cClassTrib: '200003', gIBSCBS: gIBSCBS(true) } });
        expect(rtc.pIBSUF).toBe('0.0500');
        expect(rtc.pCBS).toBe('0.3600');
        // IBS Município sem gRed continua com a alíquota vigente
        expect(rtc.pIBSMun).toBe('0.0000');
    });

    it('aliquotaRtc ignora gRed sem pAliqEfet', () => {
        expect(aliquotaRtc({ pCBS: '0.9', gRed: {} }, 'pCBS')).toBe('0.9');
        expect(aliquotaRtc(undefined, 'pCBS')).toBeUndefined();
    });

    it('Imposto Seletivo usa sempre pIS', () => {
        const rtc = getItemRtc({ IS: { CSTIS: '000', cClassTribIS: '000001', vBCIS: 50, pIS: 2, vIS: '1.00' } });
        expect(rtc).toMatchObject({ temIS: true, temIBSCBS: false, vBCIS: 50, pIS: 2, vIS: '1.00' });
    });

    it('item sem grupos RTC não inventa valores', () => {
        const rtc = getItemRtc({ ICMS: {} });
        expect(rtc.temIBSCBS).toBe(false);
        expect(rtc.temIS).toBe(false);
        expect(rtc.vIBSUF).toBeUndefined();
    });

    it('totais: principais e monofásicos só quando existirem no XML', () => {
        expect(getTotaisRtc({ ICMSTot: {} })).toBeNull();

        const t = getTotaisRtc({
            ISTot: { vIS: '1.00' },
            IBSCBSTot: {
                gIBS: { gIBSUF: { vIBSUF: '0.10' }, gIBSMun: { vIBSMun: '0.20' } },
                gCBS: { vCBS: '0.90' },
            },
        });
        expect(t.principais.map((c) => c.valor)).toEqual(['0.90', '0.10', '0.20', '1.00']);
        expect(t.monofasicos).toHaveLength(0);

        const m = getTotaisRtc({
            IBSCBSTot: { gMono: { vIBSMono: '1', vCBSMono: '2', vIBSMonoReten: '3', vCBSMonoReten: '4' } },
        });
        expect(m.monofasicos.map((c) => c.valor)).toEqual(['1', '2', '3', '4']);
        expect(getTotaisRtc({ IBSCBSTot: { gMono: { vIBSMono: '1', vCBSMono: '2' } } }).monofasicos).toHaveLength(2);
    });

    it('documentoTemRtc: XML sem grupos RTC mantém o leiaute clássico', () => {
        expect(documentoTemRtc([{ imposto: { ICMS: {} } }], { ICMSTot: {} })).toBe(false);
        expect(documentoTemRtc({ imposto: { IBSCBS: {} } }, { ICMSTot: {} })).toBe(true);
        expect(documentoTemRtc([{ imposto: {} }], { IBSCBSTot: {} })).toBe(true);
    });

    it('linhas facultativas do ICMS: só aparecem com algum valor diferente de zero', () => {
        expect(getLinhasIcmsOpcionais({ ICMSTot: { vFCP: '0.00', vFCPST: '0.00', vICMSUFDest: '0.00' } })).toEqual([]);

        const fcp = getLinhasIcmsOpcionais({ ICMSTot: { vFCP: '1.50', vFCPST: '0.00', vICMSUFDest: '2.00', vFCPUFDest: '0.50' } });
        expect(fcp).toHaveLength(1);
        expect(fcp[0].map((c) => c.valor)).toEqual(['1.50', '0.00', '2.00', '0.50']);

        const mono = getLinhasIcmsOpcionais({ ICMSTot: { qBCMono: '10', vICMSMono: '3.00' } });
        expect(mono).toHaveLength(1);
        expect(mono[0][0].rotulo).toBe('BC DO ICMS MONOFÁSICO');
        expect(getLinhasIcmsOpcionais({})).toEqual([]);
    });

    it('ISSQN: só com ISSQNtot no XML, sem inventar a inscrição municipal', () => {
        expect(getIssqn({ ICMSTot: {} }, { IM: '1' })).toBeNull();
        const q = getIssqn({ ISSQNtot: { vServ: 50, vBC: 50, vISS: 2.5 } }, {});
        expect(q.map((c) => c.valor)).toEqual([undefined, 50, 50, 2.5]);
    });
});
