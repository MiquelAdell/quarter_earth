"""Fit the quick temperature estimate that original_search uses.

fit.py OUTPUT SAMPLES...   (samples from original_search or original_game)
"""
import json
import sys

import numpy as np

D=[json.loads(l) for f in sys.argv[2:] for l in open(f)]
D=[d for d in D if max(abs(x[0]) for x in d['emissions'])<50]
taus=[1.5,8,40,200,3000]
def feats(e):
    e=np.array(e);n=len(e);out=np.zeros((n,len(taus)*3))
    for k,t in enumerate(taus):
        a=np.zeros(3)
        for i in range(n):
            a=a*np.exp(-1/t)+e[i];out[i,k*3:k*3+3]=a
    return out
sc=np.tile([10,350,10],len(taus))*np.repeat([1.5,8,20,30,30],3)
def design(ds,Y=66):
    X=[];y=[];w=[]
    for d in ds:
        F=feats(d['emissions'])/sc
        for i,t in enumerate(d['temps']):
            b=np.zeros(Y);b[i]=1;X.append(np.r_[b,F[i]]);y.append(t);w.append(d.get('w',1))
    return np.array(X),np.array(y),np.sqrt(w)
def fit(ds):
    X,y,w=design(ds);lam=np.r_[np.full(66,1e-6),np.full(len(sc),1e-3)]
    return np.linalg.solve((X*w[:,None]).T@(X*w[:,None])+np.diag(lam),(X*w[:,None]).T@(y*w))
rng=np.random.RandomState(0);idx=rng.permutation(len(D));f=len(D)//4
err=[]
for k in range(4):
    te=set(idx[k*f:(k+1)*f]);c=fit([d for i,d in enumerate(D) if i not in te]);X,y,_=design([D[i] for i in te]);err+=list(X@c-y)
print(len(D),'games, unseen error rms',np.sqrt(np.mean(np.square(err))).round(4),'max',np.abs(err).max().round(3))
c=fit(D);w=c[66:]/sc
json.dump(dict(baseline=list(c[:66]),decays=[[t,list(w[k*3:k*3+3])] for k,t in enumerate(taus)]),open(sys.argv[1],'w'))
