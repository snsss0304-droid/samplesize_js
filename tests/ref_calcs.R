suppressMessages(library(shiny))
for (f in c("power_functions.R","stat_functions.R","module_calc.R","calculators.R")) source(file.path("/home/claude/SampleSizeLive/lib", f))
D <- list(
 survey=list(fml="cochran_fin",N=1000,conf="0.95",p=.5,e=.05),
 survey2=list(id="survey",fml="yamane",N=1000,conf="0.95",p=.5,e=.05),
 survey3=list(id="survey",fml="cochran_inf",N=1000,conf="0.99",p=.3,e=.04),
 prop_prec=list(p=.25,d=.05,conf="0.95",method="wilson"),
 prop_prec2=list(id="prop_prec",p=.12,d=.03,conf="0.90",method="exact"),
 mean_prec=list(mean=100,sd=15,E=2.5,conf="0.95"),
 two_prec=list(type="rd",p1=.3,p2=.15,rd_method="newcombe",delta=2,sd1=5,sd2=5,r=1,w=.15,conf="0.95"),
 two_prec_or=list(id="two_prec",type="or",p1=.3,p2=.15,rd_method="newcombe",delta=2,sd1=5,sd2=5,r=1,w=2,conf="0.95"),
 two_prec_md=list(id="two_prec",type="md",p1=.3,p2=.15,rd_method="newcombe",delta=2,sd1=5,sd2=5,r=2,w=3,conf="0.95"),
 means_test=list(test="two_sample",k=3,f=.25,es_mode="raw",d=.5,diff=5,sd=10,r=1,alt="two.sided",alpha="0.05",power="0.80"),
 means_r2=list(id="means_test",test="two_sample",k=3,f=.25,es_mode="d",d=.4,diff=5,sd=10,r=2,alt="greater",alpha="0.05",power="0.90"),
 means_anova=list(id="means_test",test="anova",k=4,f=.25,es_mode="raw",d=.5,diff=5,sd=10,r=1,alt="two.sided",alpha="0.05",power="0.80"),
 means_less=list(id="means_test",test="paired",k=4,f=.25,es_mode="d",d=.5,diff=5,sd=10,r=1,alt="less",alpha="0.05",power="0.80"),
 one_prop_test=list(p0=.7,p1=.8,alt="two.sided",margin=.1,alpha="0.05",power="0.80",primary="exact"),
 one_prop_h=list(id="one_prop_test",p0=.7,p1=.6,alt="less",margin=.1,alpha="0.05",power="0.80",primary="h"),
 one_prop_eq=list(id="one_prop_test",p0=.7,p1=.72,alt="equivalence",margin=.1,alpha="0.05",power="0.80",primary="exact"),
 two_prop_test=list(p1=.6,p2=.4,alt="two.sided",margin=.1,r=1,alpha="0.05",power="0.80"),
 two_prop_eq=list(id="two_prop_test",p1=.7,p2=.7,alt="equivalence",margin=.1,r=1.5,alpha="0.05",power="0.80"),
 chisq=list(mode="prop",p1=.6,p0=.4,r=1,w=.3,rows=3,cols=2,alpha="0.05",power="0.80"),
 chisq2=list(id="chisq",mode="manual",p1=.6,p0=.4,r=1,w=.3,rows=3,cols=3,alpha="0.05",power="0.80"),
 cor_test=list(r=.3,alt="two.sided",alpha="0.05",power="0.80"),
 cor_prec=list(method="spearman",r=.5,w=.2,conf="0.95"),
 icc=list(approach="prec",k=2,rho=.8,w=.2,conf="0.95",rho0=.6,rho1=.8,sided="1",alpha="0.05",power="0.80"),
 icc_h=list(id="icc",approach="hyp",k=3,rho=.8,w=.2,conf="0.95",rho0=.6,rho1=.8,sided="2",alpha="0.05",power="0.80"),
 cronbach=list(calpha=.8,k=10,w=.1,conf="0.95"),
 sens_spec=list(metric="sens",value=.85,prev=.2,d=.05,method="wilson",conf="0.95"),
 spec=list(id="sens_spec",metric="spec",value=.9,prev=.3,d=.04,method="agresti-coull",conf="0.95"),
 auc=list(auc=.8,prev=.3,w=.1,conf="0.95"),
 lr=list(which="pos",sens=.8,spec=.76,prev=.5,w=1,conf="0.95"),
 lr_neg=list(id="lr",which="neg",sens=.8,spec=.76,prev=.5,w=.2,conf="0.95")
)
out <- list()
for (nm in names(D)) {
  inp <- D[[nm]]; id <- if (!is.null(inp$id)) inp$id else nm; inp$id <- NULL
  r <- CALCS[[id]]$compute(inp)
  out[[nm]] <- list(id=id, input=inp, n_req=unname(up(r$groups)), th=r$text_th, en=r$text_en, method=r$method)
}
writeLines(jsonlite::toJSON(out, auto_unbox=TRUE, digits=NA), "ref_calcs.json")
