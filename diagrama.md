graph TD
    A[Inicio] --> B{Plan?}
    B -->|Construir| C[Enganche ≥20%?]
    B -->|Invertir| D[Enganche ≥20%?]
    
    C -->|Sí| E[Crédito/Infonavit?]
    C -->|No| F[Enganche ≥10%?]
    
    E -->|Sí| G{Tiempo ≤6 meses?}
    G -->|Sí| H[Combinación 1: A1]
    G -->|No| I[Tiempo ≤12 meses?]
    I -->|Sí| J[Combinación 2: A1]
    
    F -->|Sí| K[Crédito/Infonavit?]
    F -->|No| L[Enganche <5%?]
    
    K -->|Sí| M{Tiempo ≤36 meses?}
    M -->|Sí| N[Combinación 4: A3,B1-B3]
    
    D -->|Sí| O[Crédito/Infonavit?]
    
    D -->|No| P[Enganche >10%?]
    P -->|No| DD{Enganche <5%?}
    DD -->|Sí| FF[Combinación 7: B3]
    P -->|Sí| Q{Tiempo ≤36 meses?}
    Q -->|NO| SS{Tiempo ≤48 meses?}
    SS -->|Sí| SA[Combinación 5: A3,B2-B3]
    SS -->|No| UU[Combinación 7: B3]

    O -->|Sí| AA{Tiempo ≤36 meses?}
    O -->|No| P[Enganche >10%?]
    Q -->|Sí| R[Combinación 3: A2-A3,B1-B3]
    
    AA -->|Sí| BB[Combinación 2: A1]
    AA -->|No| CC[Combinación 3: A3,B1-B3]
    L -->|Sí| S[Sin crédito?]
    S -->|Sí| T[Combinación 6: B3]
    S -->|No| U[Combinación 7: B3]
    
    N -->|No| V[Edad <50?]
    V -->|Sí| W[Tiempo ≤48 meses?]
    W -->|Sí| X[Combinación 5: A3,B2-B3]
    W -->|No| Y[Combinación 7: B3]