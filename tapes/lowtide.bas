10 REM ** LOW TIDE **
20 REM by Jude Ansell, for the evenings
30 REM It has no tune and no end. SPACE stops it.
40 PROC setup
50 REPEAT
60 PROC breathe:PROC bell
70 WAIT 2
80 UNTIL KEY(72)
90 SOUND OFF:PROC ay(8,0):PROC ay(9,0):PROC ay(10,0):PROC ay(7,&38)
95 BAND OFF:MODE 0:END
1000 DEF PROC setup
1010 i%=0:j%=0:v%=0:w%=0:n%=0:s%=0:g%=0:DIM r%(6),b%(9),p%(1),q%(1),t%(1),x%(11),y%(11)
1020 RESTORE 1200:FOR i%=0 TO 6:READ r%(i%):NEXT:FOR i%=0 TO 9:READ b%(i%):NEXT
1030 SOUND OFF:BAND OFF:BAND CLEAR:MODE 1:BORDER 0:COLOUR 15,1:CLS
1040 PALETTE 2,&2A:PALETTE 3,&3D:PALETTE 0,0:PALETTE 1,0
1050 REM the sky, the last light, and the sea
1060 RESTORE 1220:FOR i%=0 TO 11:READ j%,v%:BAND j%,1,v%:NEXT:BAND ON
1070 FOR i%=0 TO 11:x%(i%)=RND(30):y%(i%)=0:NEXT
1080 REM voice 0 breathes in now, voice 1 a little later
1090 k%=r%(0):p%(0)=0:q%(0)=6:t%(0)=k%:p%(1)=-40:q%(1)=5:t%(1)=k% DIV 2+2
1100 PROC ay(7,&1C):PROC ay(8,0):PROC ay(9,0):PROC ay(10,0):PROC ay(11,0):PROC ay(12,90)
1110 c%=14:a%=0:o%=0
1120 ENDPROC
1190 REM the low notes D, A, G, C, E; and the bells
1200 DATA 1490,1989,1116,1672,1328,1490,995
1210 DATA 373,332,279,249,209,186,166,140,124,93
1220 DATA 0,&00,40,&01,72,&02,96,&12,112,&11,120,&10,124,&20,128,&10,132,&01,148,&02,164,&01,180,&00
2000 REM straight into the sound chip: register, value
2010 DEF PROC ay(i%,j%)
2020 OUT &30,i%:OUT &31,j%:ENDPROC
2100 REM Two voices swell and fade, each at its own pace. When one is silent
2110 REM it picks another note, so you never hear it change
2120 DEF PROC breathe
2130 FOR n%=0 TO 1:p%(n%)=p%(n%)+q%(n%):IF p%(n%)>359 THEN PROC other
2140 v%=0:IF p%(n%)>0 THEN v%=SIN(p%(n%)*PI/360)*(11-n%)+.5
2150 REM a little out of tune, and never quite the same: that makes it shimmer
2160 w%=t%(n%)+SIN(s%/23+n%*2)*(3-n%):OUT &30,n%*2:OUT &31,w% AND 255:OUT &30,n%*2+1:OUT &31,w% DIV 256
2170 OUT &30,8+n%:OUT &31,v%:NEXT
2180 s%=s%+1:IF s%>3000 THEN s%=0
2190 REM the light on the water breathes along
2200 g%=v% DIV 3:BAND 124,1,&20+(g%>1)*-1+(g%>2)*-&10
2210 REM the wind has channel 2 when there is no bell
2220 IF a%=0 THEN w%=SIN(s%/31)*4+SIN(s%/12)*2+2:IF w%<0 THEN w%=0
2230 IF a%=0 THEN PROC ay(10,w%):PROC ay(6,28-w%)
2240 ENDPROC
2300 DEF PROC other
2310 p%(n%)=-RND(30):q%(n%)=RND(4)+3:IF n%=0 THEN k%=r%(RND(7)-1):t%(0)=k%:ENDPROC
2320 ON RND(4) GOTO 2330,2340,2350,2330
2330 t%(1)=k% DIV 2+2:ENDPROC
2340 t%(1)=k%*2 DIV 3+1:ENDPROC
2350 t%(1)=k% DIV 3+1:ENDPROC
2400 REM now and then a bell, and a star for it
2410 DEF PROC bell
2420 IF a% THEN a%=a%-1:IF a%=0 THEN PROC ay(7,&1C):PROC ay(10,0):c%=RND(22)+4:IF RND(3)=1 THEN c%=1
2430 IF a% THEN ENDPROC
2440 c%=c%-1:IF c%>0 THEN ENDPROC
2450 j%=b%(RND(10)-1):OUT &30,4:OUT &31,j% AND 255:OUT &30,5:OUT &31,j% DIV 256
2460 PROC ay(7,&38):PROC ay(10,16):PROC ay(13,0):a%=11
2470 IF y%(o%) THEN TILE x%(o%),y%(o%),32
2480 x%(o%)=RND(30):y%(o%)=RND(10):TILE x%(o%),y%(o%),46+(RND(3)=1)*4
2490 o%=(o%+1) MOD 12
2500 ENDPROC
