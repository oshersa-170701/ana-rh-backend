# Graph Report - ana-rh-backend  (2026-09-06)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 588 nodes · 1095 edges · 25 communities (24 shown, 1 thin omitted)
- Extraction: 95% EXTRACTED · 5% INFERRED · 0% AMBIGUOUS · INFERRED: 51 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `e9911f0f`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- nominas.service.ts
- asistencias.service.ts
- Empleado
- usuarios.service.ts
- @nestjs/testing
- empresas.service.ts
- package.json
- EmpleadosService
- NominaDetalleService
- devDependencies
- @nestjs/common
- IncidenciasService
- compilerOptions
- dependencies
- CreateIncidenciaDto
- scripts
- AppService
- CreateEmpleadoDto
- jest
- empleados.controller.ts
- nest-cli.json
- TipoIncidencia
- eslint.config.mjs
- main.ts
- tsconfig.build.json

## God Nodes (most connected - your core abstractions)
1. `@nestjs/common` - 30 edges
2. `compilerOptions` - 22 edges
3. `Empleado` - 21 edges
4. `@nestjs/testing` - 19 edges
5. `Empresa` - 18 edges
6. `@nestjs/typeorm` - 17 edges
7. `Nomina` - 16 edges
8. `AsistenciasService` - 16 edges
9. `EmpleadosService` - 16 edges
10. `typeorm` - 16 edges

## Surprising Connections (you probably didn't know these)
- `NominaDetalle` --references--> `Empleado`  [EXTRACTED]
  src/nomina-detalle/entities/nomina-detalle.entity.ts → src/empleados/entities/empleado.entity.ts
- `Nomina` --references--> `Empresa`  [EXTRACTED]
  src/nominas/entities/nomina.entity.ts → src/empresas/entities/empresa.entity.ts
- `CreateIncidenciaDto` --references--> `TipoIncidencia`  [EXTRACTED]
  src/incidencias/dto/create-incidencia.dto.ts → src/incidencias/entities/incidencia.entity.ts
- `NominaDetalle` --references--> `Nomina`  [EXTRACTED]
  src/nomina-detalle/entities/nomina-detalle.entity.ts → src/nominas/entities/nomina.entity.ts
- `CreateNominaDto` --references--> `EstatusNomina`  [EXTRACTED]
  src/nominas/dto/create-nomina.dto.ts → src/nominas/entities/nomina.entity.ts

## Import Cycles
- None detected.

## Communities (25 total, 1 thin omitted)

### Community 0 - "nominas.service.ts"
Cohesion: 0.06
Nodes (40): OneToMany, Query, NominaDetalle, Column, CreateDateColumn, Entity, JoinColumn, ManyToOne (+32 more)

### Community 1 - "asistencias.service.ts"
Cohesion: 0.06
Nodes (35): AsistenciasController, Body, Controller, Delete, Get, Param, Patch, Post (+27 more)

### Community 2 - "Empleado"
Cohesion: 0.06
Nodes (40): typeorm, InjectRepository, Asistencia, Column, CreateDateColumn, Entity, JoinColumn, ManyToOne (+32 more)

### Community 3 - "usuarios.service.ts"
Cohesion: 0.09
Nodes (21): CreateUsuarioDto, IsNotEmpty, IsString, MinLength, UpdateUsuarioDto, Column, CreateDateColumn, Entity (+13 more)

### Community 4 - "@nestjs/testing"
Cohesion: 0.09
Nodes (18): @nestjs/testing, CreateSucursaleDto, IsNotEmpty, IsOptional, IsString, IsUUID, UpdateSucursaleDto, SucursalesController (+10 more)

### Community 5 - "empresas.service.ts"
Cohesion: 0.10
Nodes (19): CreateEmpresaDto, IsNotEmpty, IsOptional, IsString, Length, IsBoolean, IsOptional, UpdateEmpresaDto (+11 more)

### Community 6 - "package.json"
Cohesion: 0.06
Nodes (35): author, description, license, name, private, version, axios, bcrypt (+27 more)

### Community 7 - "EmpleadosService"
Cohesion: 0.11
Nodes (13): EmpleadosController, Body, Controller, Delete, Get, Param, Patch, Post (+5 more)

### Community 8 - "NominaDetalleService"
Cohesion: 0.14
Nodes (12): CreateNominaDetalleDto, UpdateNominaDetalleDto, NominaDetalleController, Body, Controller, Delete, Get, Param (+4 more)

### Community 9 - "devDependencies"
Cohesion: 0.08
Nodes (26): devDependencies, eslint, eslint-config-prettier, @eslint/eslintrc, @eslint/js, eslint-plugin-prettier, globals, jest (+18 more)

### Community 10 - "@nestjs/common"
Cohesion: 0.15
Nodes (16): @nestjs/common, @nestjs/typeorm, AppModule, Module, EmpleadosModule, Module, EmpresasModule, Module (+8 more)

### Community 11 - "IncidenciasService"
Cohesion: 0.14
Nodes (10): IncidenciasController, Body, Controller, Delete, Get, Param, Patch, Post (+2 more)

### Community 12 - "compilerOptions"
Cohesion: 0.09
Nodes (22): compilerOptions, allowSyntheticDefaultImports, baseUrl, declaration, emitDecoratorMetadata, esModuleInterop, experimentalDecorators, forceConsistentCasingInFileNames (+14 more)

### Community 13 - "dependencies"
Cohesion: 0.12
Nodes (17): dependencies, axios, bcrypt, class-transformer, class-validator, mysql2, @nestjs/axios, @nestjs/common (+9 more)

### Community 14 - "CreateIncidenciaDto"
Cohesion: 0.22
Nodes (10): CreateIncidenciaDto, IsEnum, IsNotEmpty, IsNumber, IsOptional, IsString, IsUUID, Matches (+2 more)

### Community 15 - "scripts"
Cohesion: 0.15
Nodes (13): scripts, build, format, lint, start, start:debug, start:dev, start:prod (+5 more)

### Community 16 - "AppService"
Cohesion: 0.29
Nodes (5): AppController, Controller, Get, AppService, Injectable

### Community 17 - "CreateEmpleadoDto"
Cohesion: 0.20
Nodes (10): CreateEmpleadoDto, IsBoolean, IsNotEmpty, IsNumber, IsOptional, IsString, Length, Transform (+2 more)

### Community 18 - "jest"
Cohesion: 0.22
Nodes (9): jest, collectCoverageFrom, coverageDirectory, moduleFileExtensions, rootDir, testEnvironment, testRegex, transform (+1 more)

### Community 19 - "empleados.controller.ts"
Cohesion: 0.48
Nodes (4): class-transformer, class-validator, @nestjs/mapped-types, UpdateEmpleadoDto

### Community 20 - "nest-cli.json"
Cohesion: 0.33
Nodes (5): collection, compilerOptions, deleteOutDir, $schema, sourceRoot

### Community 21 - "TipoIncidencia"
Cohesion: 0.33
Nodes (6): TipoIncidencia, FALTA, HORA_EXTRA, PERMISO, RETARDO, VACACIONES

### Community 22 - "eslint.config.mjs"
Cohesion: 0.50
Nodes (3): @eslint/js, globals, typescript-eslint

### Community 24 - "tsconfig.build.json"
Cohesion: 0.50
Nodes (3): ./tsconfig.json, exclude, extends

## Knowledge Gaps
- **135 isolated node(s):** `BORRADOR`, `PAGADA`, `TIMBRADA`, `FACIAL`, `MANUAL` (+130 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 285 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **1 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `@nestjs/common` connect `@nestjs/common` to `nominas.service.ts`, `asistencias.service.ts`, `usuarios.service.ts`, `@nestjs/testing`, `empresas.service.ts`, `package.json`, `NominaDetalleService`, `CreateIncidenciaDto`, `AppService`, `empleados.controller.ts`, `main.ts`?**
  _High betweenness centrality (0.301) - this node is a cross-community bridge._
- **Why does `@nestjs/typeorm` connect `@nestjs/common` to `nominas.service.ts`, `asistencias.service.ts`, `usuarios.service.ts`, `@nestjs/testing`, `empresas.service.ts`, `package.json`, `CreateIncidenciaDto`?**
  _High betweenness centrality (0.094) - this node is a cross-community bridge._
- **Why does `devDependencies` connect `devDependencies` to `package.json`?**
  _High betweenness centrality (0.079) - this node is a cross-community bridge._
- **What connects `BORRADOR`, `PAGADA`, `TIMBRADA` to the rest of the system?**
  _135 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `nominas.service.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.06299603174603174 - nodes in this community are weakly interconnected._
- **Should `asistencias.service.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.06327683615819209 - nodes in this community are weakly interconnected._
- **Should `Empleado` be split into smaller, more focused modules?**
  _Cohesion score 0.060129509713228495 - nodes in this community are weakly interconnected._