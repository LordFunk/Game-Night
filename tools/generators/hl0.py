import csv,glob,json,collections
D='/home/claude/open-numbers/ddf--open_numbers--world_development_indicators/'
c={x['cca3'].lower():x for x in json.load(open(glob.glob('/tmp/w/geo/x_world-countries*/package/countries.json')[0]))}
def load(ind,y1=2010,y2=2026):
    out={}
    for r in csv.DictReader(open(f'{D}datapoints/ddf--datapoints--{ind}--by--geo--time.csv')):
        y=int(r['time']);v=r[ind]
        if v and y1<=y<=y2 and r['geo'] in c and (r['geo'] not in out or out[r['geo']][1]<y): out[r['geo']]=(float(v),y)
    return out
if __name__=='__main__':
    for i in ['sp_pop_totl','ag_srf_totl_k2','en_pop_dnst','sp_dyn_le00_in','sh_alc_pcap_li','st_int_arvl','ag_lnd_prcp_mm','ag_lnd_frst_zs','sh_prv_smok','is_rrs_totl_km','en_ghg_co2_pc_ce_ar5','sg_gen_parl_zs','sp_dyn_tfrt_in','ny_gdp_pcap_cd','eg_use_elec_kh_pc','ms_mil_totl_p1','sp_pop_65up_to_zs','sp_pop_0014_to_zs','is_air_psgr','eg_elc_nucl_zs','eg_elc_rnew_zs','sp_urb_totl_in_zs','ip_pat_resd']:
        o=load(i);s=o.get('swe');d=o.get('deu');print(i,len(o),'SWE',s,'DEU',d,'CHN',o.get('chn'),collections.Counter(y for _,y in o.values()).most_common(2))
