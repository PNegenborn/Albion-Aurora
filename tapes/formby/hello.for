C     The first one: WRITE with a FORMAT.
C     F3 starts it.
      PROGRAM HELLO
      INTEGER I
      REAL ROOT
      WRITE (*,10)
   10 FORMAT (' FORMBY SAYS HELLO'//' NUMBER',
     +        6X,'ROOT'/1X,16('-'))
      DO 30 I = 1, 10
         ROOT = SQRT(REAL(I))
         WRITE (*,20) I, ROOT
   20    FORMAT (1X,I6,F10.5)
   30 CONTINUE
      END
