# m2: same model as m.py; only the step probabilities touched by changes 5-8 differ. Every change is an ASSUMPTION.
def u(ps):
    r=1
    for p in ps: r*=1-p
    return 1-r
S={'L':dict(aff=.01,save=.02,share=.003,dl=.005,copy=.01),
   'B':dict(aff=.025,save=.05,share=.01,dl=.015,copy=.03),
   'H':dict(aff=.05,save=.10,share=.02,dl=.04,copy=.06)}
# ASSUMPTION (5): Copy Korean on first screen; only people really taking a taxi soon use it -> copy x1.3 L/B, x1.33 H
for k,v in {'L':.013,'B':.04,'H':.08}.items(): S[k]['copy']=v
# ASSUMPTION (5): Save for offline on first screen; PNG of a taxi card is a niche want -> dl +0.002/+0.005/+0.01
for k,v in {'L':.007,'B':.02,'H':.05}.items(): S[k]['dl']=v
# ASSUMPTION (8): share of savers who undo every save in the session (tap-to-try hearts) -> no longer counted
UNSAVE={'L':.25,'B':.15,'H':.08}
# ASSUMPTION (6): of net savers, share who click toast/mylist send and actually Copy link/Share (list_share)
SEND={'L':.03,'B':.08,'H':.15}
homeview={'L':.25,'B':.40,'H':.55}
homeown={'L':dict(save=.01,share=.003),'B':dict(save=.03,share=.005),'H':dict(save=.06,share=.01)}
shr={'L':dict(save=.05,dl=.03,share=.02,view=.3),'B':dict(save=.10,dl=.07,share=.04,view=.5),'H':dict(save=.20,dl=.12,share=.08,view=.7)}
# ASSUMPTION (7): welcome line/banner on shared landings -> import +small (box existed), postcard/hangul make-own dl/share up
shr['L'].update(save=.052,dl=.035,share=.022); shr['B'].update(save=.11,dl=.09,share=.05); shr['H'].update(save=.22,dl=.15,share=.10)
mix={'L':(.80,.12,.08),'B':(.75,.15,.10),'H':(.70,.15,.15)}  # unchanged
res={}
for k in 'LBH':
    s=dict(S[k]); ns_=1-UNSAVE[k]
    s['save']*=ns_                              # net saves only (8)
    s['share']=u([s['share'],s['save']*SEND[k]])  # save -> send list (6); counts as share, also in exSave
    srch=u(s.values()); srch_ns=u([v for n,v in s.items() if n!='save'])
    hs=homeown[k]['save']*ns_; hsh=u([homeown[k]['share'],hs*SEND[k]])
    home=u([homeview[k]*srch,hs,hsh]); home_ns=u([homeview[k]*srch_ns,hsh])
    sh=shr[k]  # list_import is never undone -> shared save not discounted
    shared=u([sh['save'],sh['dl'],sh['share'],sh['view']*srch]); shared_ns=u([sh['dl'],sh['share'],sh['view']*srch_ns])
    w=mix[k]; tot=w[0]*srch+w[1]*home+w[2]*shared; ns=w[0]*srch_ns+w[1]*home_ns+w[2]*shared_ns
    res[k]=(tot,ns)
    print(k,'search %.3f/%.3f home %.3f/%.3f shared %.3f/%.3f TOTAL %.3f exSave %.3f'%(srch,srch_ns,home,home_ns,shared,shared_ns,tot,ns))
assert res['L'][0]<res['B'][0]<res['H'][0]
# sensitivity: share-traffic lever (base, mix 60/15/25) -- NOT the fair comparison, info only
