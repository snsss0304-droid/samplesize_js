suppressMessages(library(pROC))
src <- readLines("/mnt/user-data/uploads/fe01c712-ROC_Curve_Sample_Size_Calculator__with_Dropout_Rate__Formula___IRB_Script_.R")
eval(parse(text = src[4:61]))
out <- list()
for (a in c(.6,.7,.8,.9)) for (k in c(.5,1,2)) for (alt in c("two.sided","one.sided")) for (pw in c(.8,.9)) {
  r <- power.roc.test(auc=a, sig.level=.05, power=pw, kappa=k, alternative=alt)
  out[[length(out)+1]] <- list(fn="rocOne", args=list(a,.05,pw,k,alt), val=r$ncases) }
for (pr in list(c(.85,.7),c(.75,.8),c(.9,.85))) for (k in c(1,2)) for (alt in c("two.sided","one.sided")) for (pd in c(TRUE,FALSE)) for (rr in c(.3,.6)) {
  r <- calc_two_roc_ss(pr[1],pr[2],.05,.8,k,alt,pd,rr)
  out[[length(out)+1]] <- list(fn="rocTwo", args=list(pr[1],pr[2],.05,.8,k,alt,pd,rr), val=if (is.null(r)) NA else r$ncases) }
writeLines(jsonlite::toJSON(out, auto_unbox=TRUE, digits=NA), "/home/claude/ssjs/tests/ref_roc.json"); cat(length(out), "cases\n")
