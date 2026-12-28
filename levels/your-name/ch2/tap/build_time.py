import numpy as np,cutx
st=cutx.steady(np.load('g2.npz')['beats']);T=lambda q:float(np.interp(q,np.arange(len(st)),st))
