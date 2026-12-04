# Evidencias de cierre de la segunda iteración

Las transcripciones se copiaron de las ejecuciones previas a este directorio del proyecto. La referencia de Git de esas ejecuciones fue `a2b955a` con los cambios de la primera fase y del seed en el árbol de trabajo. Los archivos de evidencia contienen resultados resumidos por grupo y no incluyen datos de MongoDB, hashes de contraseñas, credenciales ni archivos de entorno.

| Archivo | Entorno y resultado | SHA-256 |
| --- | --- | --- |
| [Regresión HTTP y Chrome](grupo5-cierre-evidencia.txt) | API JSON aislada y Chrome con datos ficticios. 14 grupos aprobados, incluidos ocho HTTP y seis de navegador. Los controles de pantalla usaron una sesión simulada. | `5410E154ACE4C8DB4769AE0693EEF937277D8CC4CB04B318DD94B0B04F07F8B3` |
| [Inicialización MongoDB](grupo5-mongo-seed-evidencia.txt) | Instancia local MongoDB independiente. Primera carga de 14 documentos, repetición sin inserciones y comprobaciones de conservación, relaciones y hashes. | `6F80F0FBFB7ABE42659B62EFBF69F0A407F67C9E47C84A753E4962E045FF3F2A` |
| [Chrome final](final-chrome.txt) | Chrome 158.0.8127.89, 23 grupos aprobados. | `73A8013F99FBA6513951BB8E13AB9188090DEB2F503FF45A201372CB762ECCBB` |
| [Edge final](final-edge.txt) | Edge 158.0.4370.45, 23 grupos aprobados. | `E37F353EB300204744983B77066F08FEEE7C5814D6975929B4E4629C2A021D4F` |
| [Mongo final](final-mongo.txt) | MongoDB aislado, moneda Colones y 5 grupos aprobados. | `9B557A561D1CA86FD2191BFF744A5D3B99F62D5D011D2AAAF7EE4D616796B7F3` |

Las dos transcripciones corresponden a ejecuciones independientes. El registro histórico de regresión se normalizó como texto UTF-8 y se retiró la ruta temporal de la copia para el repositorio. La evidencia de inicio de sesión y permisos de los cinco roles debe obtenerse después de integrar el adaptador de la API con la sesión definitiva.
