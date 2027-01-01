#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Character.h"
#include "MashahirnameCharacter.generated.h"

class USpringArmComponent;
class UCameraComponent;

UCLASS()
class MASHAHIRNAMEUE5_API AMashahirnameCharacter : public ACharacter
{
    GENERATED_BODY()

public:
    AMashahirnameCharacter();
    virtual void SetupPlayerInputComponent(UInputComponent* PlayerInputComponent) override;

protected:
    virtual void BeginPlay() override;
    void MoveForward(float Value);
    void MoveRight(float Value);
    void Turn(float Value);
    void LookUp(float Value);
    void Interact();

private:
    UPROPERTY(VisibleAnywhere, Category="Camera")
    TObjectPtr<USpringArmComponent> CameraBoom;

    UPROPERTY(VisibleAnywhere, Category="Camera")
    TObjectPtr<UCameraComponent> FollowCamera;

    UPROPERTY(EditDefaultsOnly, Category="Interaction", meta=(ClampMin="100.0"))
    float InteractionDistance = 350.0f;
};