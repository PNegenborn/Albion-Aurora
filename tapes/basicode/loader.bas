10 GOTO 1000
20 CLEAR:PALETTE 0,0:COLOUR 15,0:MODE 0:ho=39:ve=23:hg=256:vg=192:sv=7:graphic=0:GOTO 1010
100 IF graphic=1 THEN graphic=0:MODE 0
101 CLS:RETURN
110 POKE &402B,ho:POKE &402C,ve:RETURN
120 ho=PEEK(&402B):ve=PEEK(&402C):RETURN
150 COLOUR 0,15:PRINT "   ";sr$;"   ";:COLOUR 15,0:RETURN
200 in$=INKEY$
201 in=0:IF in$<>"" THEN in=ASC(UPPER$(in$)):IF in=8 THEN in=127:in$=CHR$(127)
202 RETURN
210 in$=CHR$(GET):GOTO 201
220 in=0:IF ho>=0 AND ho<40 AND ve>=0 AND ve<24 THEN in=VPEEK(&3800+(ve*40+ho)*2)
221 RETURN
250 BEEP:RETURN
260 rv=RND(1):RETURN
270 fr=DPEEK(&4049)-DPEEK(&4045):IF fr<0 THEN fr=fr+65536
271 RETURN
280 RETURN
300 sr$=STR$(sr):RETURN
310 power=1:IF cn>0 THEN FOR digit=1 TO cn:power=power*10:NEXT digit
311 value=INT(ABS(sr)*power+.5):sr$=STR$(value):IF value>=1E9 THEN 316
312 IF cn>0 THEN IF LEN(sr$)<=cn THEN sr$=STRING$(cn+1-LEN(sr$),"0")+sr$
313 IF cn>0 THEN sr$=LEFT$(sr$,LEN(sr$)-cn)+"."+RIGHT$(sr$,cn)
314 IF sr<0 AND value>0 THEN sr$="-"+sr$
315 IF LEN(sr$)<=ct THEN sr$=STRING$(ct-LEN(sr$)," ")+sr$:RETURN
316 sr$=STRING$(ct,"*"):RETURN
330 sr$=UPPER$(sr$):RETURN
350 IF sr$="" THEN RETURN
351 FOR digit=1 TO LEN(sr$):value=ASC(MID$(sr$,digit,1)):GOSUB 353:NEXT digit:RETURN
353 power=0
354 IF (IN(&50) AND 1)=0 THEN OUT &50,value:OUT &51,0:RETURN
355 power=power+1:IF power<200 THEN WAIT 1:GOTO 354
356 RETURN
360 value=13:GOSUB 353:value=10:GOSUB 353:RETURN
400 IF sv<1 OR sd<1 THEN WAIT INT(sd*5):RETURN
401 SOUND 0,INT(248.58*EXP((69-sp)*.0577622650)+.5),sv,INT(sd*5):WAIT INT(sd*5):RETURN
450 power=TIME+sd*5
451 GOSUB 200:IF in$="" AND TIME<power THEN 451
452 RETURN
500 in=-1:RETURN
540 in=-1:in$="":RETURN
560 in=-1:RETURN
580 RETURN
600 PALETTE 0,0:PALETTE 1,&3F:COLOUR 1,0:MODE 2:GCOLOUR 1:graphic=1:RETURN
610 GCOLOUR 1-cn:PLOT INT(ho*256),INT(ve*192):RETURN
630 GCOLOUR 1-cn:DRAW INT(ho*256),INT(ve*192):RETURN
650 COLOUR 1-cn,cn:POKE &402B,INT(ho*32):POKE &402C,INT(ve*24):PRINT sr$;:COLOUR 1,0:RETURN
950 END
960 DEF FN square(value)=value*value
961 DEF FN round(value)=value+(INT(value+.5)-value)*-(ABS(INT(value+.5)-value)<value*1E-7)
962 DEF FN power(base,times)=FN round(EXP(times*LOG(ABS(base)-(base=0))))*-(base<>0 OR times=0)*(1+2*(base<0 AND INT(times/2)*2<>times))
990 MODE 0:IF PEEK(&F003)=66 THEN CALL &F000
991 PRINT "The reader is not in memory.":END
1000 HIMEM &F000:BORDER 0:COLOUR 15,0:MODE 0
1010 PRINT "BASICODE":PRINT "Kevin Ostler, 1984 and after":PRINT
1020 IF PEEK(&F003)<>66 THEN LOAD "PROGRAM" CODE
1030 PRINT "Put in the tape with the BASICODE":PRINT "program, wind it to the high tone,":PRINT "and press a key.":w=GET:CALL &F000
