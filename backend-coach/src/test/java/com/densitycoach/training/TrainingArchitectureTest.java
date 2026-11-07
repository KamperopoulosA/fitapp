package com.densitycoach.training;

import com.tngtech.archunit.core.importer.ClassFileImporter;
import com.tngtech.archunit.core.importer.ImportOption;
import org.junit.jupiter.api.Test;
import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.noClasses;

class TrainingArchitectureTest {
  @Test void controllersDoNotAccessPersistenceAndRulesDoNotDependOnInfrastructure() {
    var classes = new ClassFileImporter().withImportOption(ImportOption.Predefined.DO_NOT_INCLUDE_TESTS).importPackages("com.densitycoach");
    noClasses().that().resideInAPackage("..training..").and().haveSimpleNameEndingWith("Controller")
        .should().dependOnClassesThat().haveSimpleNameEndingWith("Repository").check(classes);
    noClasses().that().haveSimpleName("StrengthProgression").or().haveSimpleName("SetPrescription")
        .should().dependOnClassesThat().resideInAnyPackage("org.springframework..", "com.densitycoach.coach..", "com.densitycoach.sync..")
        .check(classes);
  }
}
