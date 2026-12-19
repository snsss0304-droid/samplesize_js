# สร้าง ref_topics.json จากแอป R Shiny (โฟลเดอร์ SampleSizeShiny) ใช้: Rscript tests/ref_topics.R <โฟลเดอร์ SampleSizeShiny> tests/ref_topics.json
a <- commandArgs(TRUE); out <- file.path(getwd(), a[2]); setwd(a[1])
suppressMessages({ library(shiny); library(jsonlite) })
for (f in list.files(c("core", "topics"), full.names = TRUE)) source(f, encoding = "UTF-8")
set.seed(1); ref <- list()
num_alt <- list(ni = list(pc = c(.7, .85, .1), pt = c(.72, .85, .12), dp = c(.1, .15), eps = c(0, 1, -2), sd = c(8, 10), dm = c(4, 5), ratio = c(.5, 1, 2)),
  case_control = list(p0 = c(.1, .3), or = c(.4, 1.5, 2.5), r = c(1, 2, 4), deff = c(1, 1.5), m = c(10, 30), icc = c(.01, .05)),
  cohort = list(p0 = c(.02, .1), rr = c(.5, 1.8, 3), or = c(.5, 2), p1 = c(.2, .35), r = c(.5, 1, 3), deff = c(1, 2), m = c(15, 25), icc = c(.02, .1)),
  survival = list(hr = c(.5, .7, 1.4), med = c(6, 18), s0 = c(.4, .8), t0 = c(12, 36), pe = c(.2, .6), A = c(0, 12, 24), F = c(6, 12), ratio = c(.5, 1, 2)),
  kappa = list(k1 = c(.6, .8), k0 = c(0, .4), d = c(.05, .1, .25), r1 = c(.1, .3, .5), r2 = c(.1, .35, .5)),
  regression = list(p = c(3, 10), u = c(1, 3), f2 = c(.02, .15), r2f = c(.15, .3), r2r = c(0, .1), B = c(.2, .5), p0 = c(.05, .3), or = c(.6, 1.5, 2), pe = c(.1, .5), hr = c(.6, 1.5), rx = c(0, .25), k = c(4, 12), ep = c(.05, .7)),
  mann_whitney = list(m1 = 50, m2 = c(45, 54.5), sd1 = c(8, 12), sd2 = c(10, 15), ps = c(.35, .6, .85), ratio = c(.5, 1, 2)),
  krejcie = list(N = c(10, 85, 1000, 25000, 1e6), P = c(.2, .5), d = c(.03, .05)))
sel <- function(fs) unlist(lapply(fs, function(f) if (f$t == "group") sel(f$fields) else if (f$t == "select") setNames(list(unname(f$opts)), f$id)), recursive = FALSE)
for (t in list(TOPIC1, TOPIC2, TOPIC3, TOPIC4, TOPIC5, TOPIC6)) for (c_ in t$calcs) for (i in 1:150) {
  inp <- field_defaults(c_$fields)
  for (k in names(s <- sel(c_$fields))) inp[[k]] <- sample(s[[k]], 1)
  for (k in names(num_alt[[c_$id]])) { z <- num_alt[[c_$id]][[k]]; inp[[k]] <- z[sample.int(length(z), 1)] }
  r <- tryCatch({ v <- collect(c_$fields, function(id) inp[[id]]); run_calc(c_, v, 10) }, error = function(e) list(error = conditionMessage(e)))
  tb <- function(d) if (is.null(d)) NULL else list(head = names(d), rows = unname(lapply(seq_len(nrow(d)), function(j) unname(vapply(d[j, ], as.character, "")))))
  ref[[length(ref) + 1]] <- if (!is.null(r$error)) list(id = c_$id, input = inp, error = r$error) else
    list(id = c_$id, input = inp, n = I(unname(r$req)), fin = I(unname(r$fin)), method = r$method, th = r$text_th, en = r$text_en, note = r$note, formula = r$formula, refs = I(r$refs),
      params = tb(r$params)$rows, compare = tb(r$compare), extra = r$extra)
}
write(toJSON(ref, auto_unbox = TRUE, digits = NA, null = "null"), out)
