C     A mug of tea in a cold laboratory: how
C     fast does it cool, and when can you
C     drink it? A line through the logarithms
C     (least squares) tells. For paper, make
C     the 6 in the PARAMETER a 7.
      PROGRAM TEA
      PARAMETER (N=8, IOUT=6)
      COMMON /LAB/ ROOM
      REAL T(N), C(N)
C     minutes, and degrees in the mug
      DATA T /0.,2.,4.,7.,10.,15.,20.,30./
      DATA C /86.,79.2,73.3,65.,58.4,48.9,
     +        41.7,32.1/
      ROOM = 17.0
      CALL FIT (T, C, N, A, B)
      WRITE (IOUT,10)
   10 FORMAT ('   A MUG OF TEA'//
     +  ' MINUTES  DEGREES  THEORY'/
     +  1X,25('-'))
      DO 30 I = 1, N
         WRITE (IOUT,20) T(I), C(I),
     +                   WARM(A,B,T(I))
   20    FORMAT (F7.0,2F9.1)
   30 CONTINUE
      WRITE (IOUT,40) -1./B, B
   40 FORMAT (/' TIME CONSTANT',F7.2,
     +  ' MINUTES'/' SLOPE',E15.4)
C     60 degrees is about right
      X = (LOG(60.-ROOM)-A)/B
      WRITE (IOUT,50) X
   50 FORMAT (' DRINK IT AFTER',F5.1)
      END

C     how warm it is after X minutes
      FUNCTION WARM (A, B, X)
      COMMON /LAB/ ROOM
      WARM = ROOM + EXP(A+B*X)
      END

C     LOG(C-ROOM) = A + B*T, as good as it gets
      SUBROUTINE FIT (T, C, N, A, B)
      REAL T(N), C(N)
      COMMON /LAB/ ROOM
      ST = 0.
      SY = 0.
      STT = 0.
      STY = 0.
      DO 10 I = 1, N
         Y = LOG(C(I)-ROOM)
         ST = ST+T(I)
         SY = SY+Y
         STT = STT+T(I)**2
         STY = STY+T(I)*Y
   10 CONTINUE
      B = (N*STY-ST*SY)/(N*STT-ST**2)
      A = (SY-B*ST)/N
      END
