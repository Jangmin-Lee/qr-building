# Reverse the m2 base case: what step rates would a 20% session conversion need? Targets, not estimates.
def u(ps):
    r=1
    for p in ps: r*=1-p
    return 1-r
B=dict(aff=.025,save=.05,share=.01,dl=.02,copy=.04); NS=1-.15; SEND=.08
homeview=.40; homeown=dict(save=.03,share=.005); shr=dict(save=.11,dl=.09,share=.05,view=.5)
def total(s, mix=(.75,.15,.10), hv=homeview):
    s=dict(s); s['save']*=NS; s['share']=u([s['share'],s['save']*SEND])
    srch=u(s.values()); srch_ns=u([v for n,v in s.items() if n!='save'])
    hs=homeown['save']*NS; hsh=u([homeown['share'],hs*SEND])
    home=u([hv*srch,hs,hsh]); home_ns=u([hv*srch_ns,hsh])
    sh=u([shr['save'],shr['dl'],shr['share'],shr['view']*srch]); sh_ns=u([shr['dl'],shr['share'],shr['view']*srch_ns])
    return mix[0]*srch+mix[1]*home+mix[2]*sh, mix[0]*srch_ns+mix[1]*home_ns+mix[2]*sh_ns
print('base now      total %.3f exSave %.3f'%total(B))
# A: scale every search-landing step rate by k
for target,idx in ((.20,0),(.20,1)):
    k=1.0
    while total({n:v*k for n,v in B.items()})[idx]<target: k+=0.01
    print('uniform x%.2f on search steps -> %s 20%%:'%(k,'total' if idx==0 else 'exSave'), {n:round(v*k,3) for n,v in B.items()})
# B: frontend-only levers (copy/dl/aff on place pages) with real affiliate links, current mix
s=dict(B, aff=.04, copy=.07, dl=.04)
print('copy 7%%, dl 4%%, aff 4%%      total %.3f exSave %.3f'%total(s))
s2=dict(s, save=.08)
print('+ save 8%%                    total %.3f exSave %.3f'%total(s2))
print('+ share-traffic mix 60/15/25 total %.3f exSave %.3f'%total(s2,(.60,.15,.25)))
